from django.test import TestCase
from django.urls import reverse

from .models import Category, City, HistoryEntry, Hotel, Place


class PublicCatalogTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.first = City.objects.create(
            name="Перше місто",
            slug="city-one",
            events={"uk": [{"title": "Виставка"}]},
        )
        cls.second = City.objects.create(name="Друге місто", slug="city-two")
        Category.objects.create(
            id="museum", name_uk="Музеї", name_en="Museums", icon="bank"
        )
        Place.objects.create(
            city=cls.first, legacy_id=7, name="Музей", category="museum",
            extra={"id": 42, "name": "Стара назва"},
        )
        Place.objects.create(city=cls.second, legacy_id=7, name="Парк")
        Hotel.objects.create(
            city=cls.first, legacy_id=19, name="Хостел",
            extra={"accommodationType": "hostel"},
        )
        HistoryEntry.objects.create(city=cls.first, title="Історія міста")

    def test_city_endpoints_distinguish_missing_and_unknown_cities(self):
        for route in ("places", "hotels", "place", "city-content", "history", "weather"):
            with self.subTest(route=route):
                url = reverse(route)
                self.assertEqual(self.client.get(url, {"city": " "}).status_code, 400)
                self.assertEqual(self.client.get(url, {"city": "Unknown"}).status_code, 404)
                self.assertEqual(self.client.post(url).status_code, 405)

    def test_place_ids_are_scoped_to_the_selected_city(self):
        for city, name in ((self.first, "Музей"), (self.second, "Парк")):
            with self.subTest(city=city):
                query = {"city": f" {city.name} "}
                places = self.client.get(reverse("places"), query).json()
                self.assertEqual([item["name"] for item in places], [name])
                self.assertEqual(places[0]["id"], 7)
                detail = self.client.get(reverse("place"), {**query, "id": 7}).json()
                self.assertEqual(detail, places[0])

    def test_lodging_subtype_is_preserved_without_leaking_across_cities(self):
        url = reverse("place")
        hotel = self.client.get(url, {"city": self.first.name, "id": 19}).json()
        self.assertEqual(hotel["category"], "hotels")
        self.assertEqual(hotel["accommodationType"], "hostel")
        self.assertEqual(hotel["photos"], [])
        self.assertIsNone(hotel["rating"])
        self.assertIsNone(self.client.get(url, {"city": self.second.name, "id": 19}).json())
        self.assertEqual(self.client.get(reverse("hotels"), {"city": self.second.name}).json(), [])

    def test_invalid_place_id_is_distinct_from_a_missing_record(self):
        for invalid in ("", "-3", "1.5", "abc"):
            with self.subTest(invalid=invalid):
                query = {"city": self.first.name, "id": invalid}
                response = self.client.get(reverse("place"), query)
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.json())

    def test_english_locale_and_missing_translations(self):
        query = {"city": self.first.name, "lang": "en-US"}
        categories = self.client.get(reverse("categories"), query).json()
        self.assertIn({"id": "museum", "name": "Museums", "icon": "bank"}, categories)
        history = self.client.get(reverse("history"), query).json()
        self.assertEqual([entry["title"] for entry in history], ["Історія міста"])
        content = self.client.get(reverse("city-content"), query).json()
        self.assertEqual(content["events"], [{"title": "Виставка"}])

        HistoryEntry.objects.create(city=self.first, language="en", title="Local history")
        translated = self.client.get(reverse("history"), query).json()
        self.assertEqual([entry["title"] for entry in translated], ["Local history"])

    def test_empty_city_returns_empty_lists(self):
        for route in ("hotels", "history"):
            with self.subTest(route=route):
                self.assertEqual(self.client.get(reverse(route), {"city": self.second.name}).json(), [])
        response = self.client.get(reverse("city-content"), {"city": self.second.name})
        self.assertEqual(response.json()["events"], [])
