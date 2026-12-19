import json
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import City, Hotel, Place


@override_settings(GOOGLE_PLACES_API_KEY="test-only")
class ReviewsTests(TestCase):
    def setUp(self):
        self.city = City.objects.create(name="Чернівці", slug="chernivtsi")
        self.point = {"latitude": 48.29161, "longitude": 25.93489}
        Place.objects.create(city=self.city, name="Чернівецька ратуша", coordinates=self.point, legacy_id=1)
        Hotel.objects.create(city=self.city, name="Готель", legacy_id=2, extra={"googlePlaceId": "TestId"})
        self.url = reverse("place-reviews")
        self.params = {"id": 1, "city": self.city.name}
        cache.delete("catalog:google-places:requests")
        self.addCleanup(cache.delete, "catalog:google-places:requests")
        connection = patch("catalog.google_places.HTTPSConnection")
        self.transport = connection.start()
        self.addCleanup(connection.stop)
        self.remote = self.transport.return_value
        self.response = self.remote.getresponse.return_value
        self.response.status = 200

    @override_settings(GOOGLE_PLACES_API_KEY="")
    def test_disabled_or_invalid_requests_do_not_contact_google(self):
        self.assertFalse(self.client.get(reverse("place"), self.params).json()["googleReviewsEnabled"])
        self.assertIsNone(self.client.get(self.url, self.params).json()["place"])
        self.assertEqual(self.client.post(self.url).status_code, 405)
        for invalid in ("", "²", "1" * 300, "-1"):
            self.assertEqual(self.client.get(self.url, {**self.params, "id": invalid}).status_code, 400)
        self.assertEqual(self.client.get(self.url, {**self.params, "id": 99}).status_code, 404)
        self.transport.assert_not_called()

    def test_search_only_on_demand_preserves_attribution_and_does_not_cache(self):
        self.assertTrue(self.client.get(reverse("place"), self.params).json()["googleReviewsEnabled"])
        self.transport.assert_not_called()
        review = {
            "authorAttribution": {"displayName": "Автор", "uri": "https://example.org/author"},
            "originalText": {"text": "Текст"}, "rating": 5,
        }
        result = {
            "displayName": {"text": "Ратуша"}, "location": self.point,
            "rating": 4.8, "userRatingCount": 83, "reviews": [review, {}],
            "attributions": [{"provider": "Provider"}],
            "googleMapsLinks": {"reviewsUri": "https://example.org/reviews"},
        }
        self.response.read.return_value = json.dumps({"places": [result]}).encode()
        for _ in range(2):
            response = self.client.get(self.url, {**self.params, "query": "ignored"})
            self.assertIn("no-store", response["Cache-Control"])
            self.assertNotIn(b"test-only", response.content)
            data = response.json()["place"]
            self.assertEqual(data["reviews"], [review])
            self.assertEqual(data["attributions"], result["attributions"])
            self.assertEqual(data["ratingCount"], 83)
            self.assertEqual(data["url"], "https://example.org/reviews")
        self.assertEqual(self.remote.request.call_count, 2)
        args, kwargs = self.remote.request.call_args
        self.assertEqual(args, ("POST", "/v1/places:searchText"))
        self.assertNotIn("ignored", json.loads(kwargs["body"])["textQuery"])
        self.assertEqual(kwargs["headers"]["X-Goog-Api-Key"], "test-only")
        self.assertIn("places.reviews", kwargs["headers"]["X-Goog-FieldMask"])

    def test_unrelated_or_distant_matches_are_not_shown(self):
        for candidate in [
            {"displayName": {"text": "Ратуша"}, "location": {**self.point, "latitude": 49}},
            {"displayName": {"text": "Кафе"}, "location": self.point},
            {},
        ]:
            self.response.read.return_value = json.dumps({"places": [candidate]}).encode()
            self.assertIsNone(self.client.get(self.url, self.params).json()["place"])

    def test_missing_coordinates_without_a_verified_id_skip_billable_search(self):
        Place.objects.create(city=self.city, name="Кафе", legacy_id=3)
        params = {**self.params, "id": 3}
        self.assertFalse(self.client.get(reverse("place"), params).json()["googleReviewsEnabled"])
        self.assertIsNone(self.client.get(self.url, params).json()["place"])
        self.transport.assert_not_called()

    def test_known_hotel_id_supports_zero_reviews(self):
        self.response.read.return_value = b'{"displayName":{"text":"Hotel"}}'
        data = self.client.get(self.url, {**self.params, "id": 2}).json()
        self.assertEqual(data["place"]["reviews"], [])
        self.assertEqual(self.remote.request.call_args.args, ("GET", "/v1/places/TestId?languageCode=uk"))

    def test_provider_error_does_not_disclose_key_and_quota_limits_calls(self):
        self.response.status = 403
        self.response.read.return_value = b"test-only"
        response = self.client.get(self.url, self.params)
        self.assertEqual(response.status_code, 503)
        self.assertNotIn(b"test-only", response.content)
        self.remote.close.assert_called_once()
        self.response.status = 200
        self.response.read.side_effect = TimeoutError()
        self.assertEqual(self.client.get(self.url, self.params).status_code, 503)
        cache.set("catalog:google-places:requests", 30, 60)
        self.assertEqual(self.client.get(self.url, self.params).status_code, 429)
        self.assertEqual(self.remote.request.call_count, 2)
