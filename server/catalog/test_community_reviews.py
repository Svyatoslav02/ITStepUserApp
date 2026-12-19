import json

from django.core.cache import cache
from django.test import TestCase

from .models import City, CommunityReview, Hotel, Place


class CommunityReviewTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        city = City.objects.create(name="Test", slug="test")
        Place.objects.create(city=city, legacy_id=1, name="Lake")
        Hotel.objects.create(city=city, legacy_id=2, name="Hotel")
        self.url = "/api/community-reviews/?city=Test&id=1"
        self.data = {"author": " Леся ", "rating": 5, "text": " Спокійно біля води. "}

    def key(self, url=None):
        response = self.client.get(url or self.url)
        self.assertIn("no-store", response["Cache-Control"])
        return {"Authorization": "Bearer " + response.json()["newKey"]}

    def save(self, key, data=None, url=None):
        return self.client.post(url or self.url, data if data is not None else self.data,
                                content_type="application/json", headers=key)

    def test_public_read_private_edit_and_delete(self):
        owner = self.key()
        result = self.save(owner).json()
        self.assertEqual(result["mine"]["author"], "Леся")
        self.assertEqual(result["reviews"], [])
        self.assertNotIn("newKey", result)
        visitor = self.key()
        page = self.client.get(self.url, headers=visitor).json()
        self.assertIsNone(page["mine"])
        self.assertEqual(page["reviews"], [result["mine"]])
        self.assertEqual(set(page["reviews"][0]), {"id", "author", "text", "rating", "updatedAt"})
        self.assertNotIn(owner["Authorization"][7:], json.dumps(page))
        self.client.delete(self.url, headers=visitor)
        self.assertEqual(CommunityReview.objects.count(), 1)
        self.save(owner, {"rating": 4, "text": "Оновлено"})
        self.assertEqual(CommunityReview.objects.count(), 1)
        self.save(visitor)
        row = self.client.get("/api/places/?city=Test").json()[0]
        self.assertEqual(row["community"], {"count": 2, "rating": 4.5, "preview": self.data["text"].strip()})
        self.assertEqual(self.client.get("/api/place/?city=Test&id=1").json(), row)
        self.assertEqual(self.client.delete(self.url, headers=owner).json()["summary"]["rating"], 5)
        self.assertEqual(self.client.delete(self.url, headers=visitor).json()["summary"]["count"], 0)

    def test_hotel_is_separate_and_paging_does_not_repeat_own_review(self):
        url = "/api/community-reviews/?city=Test&id=2"
        key = self.key(url)
        self.save(key, url=url)
        for _ in range(6):
            self.save(self.key(url), url=url)
        result = self.client.get(url, headers=key).json()
        self.assertEqual(len(result["reviews"]), 5)
        self.assertEqual(result["nextOffset"], 5)
        last = self.client.get(url + "&offset=5", headers=key).json()
        self.assertIsNone(last["nextOffset"])
        ids = {r["id"] for r in [result["mine"], *result["reviews"], *last["reviews"]]}
        self.assertEqual(len(ids), 7)
        self.assertEqual(self.client.get(self.url).json()["summary"]["count"], 0)
        self.assertEqual(self.client.get("/api/hotels/?city=Test").json()[0]["community"]["count"], 7)

    def test_preview_preserves_words_and_full_review_remains_available(self):
        key = self.key()
        content = "Досвід " * 26 + "мандрівника."
        page = self.save(key, self.data | {"text": content}).json()
        self.assertEqual(page["mine"]["text"], content)
        self.assertTrue(page["summary"]["preview"].endswith("Досвід…"))
        self.assertLessEqual(len(page["summary"]["preview"]), 161)
        self.assertEqual(self.client.delete(self.url + "&offset=bad", headers=key).status_code, 400)
        self.assertEqual(CommunityReview.objects.count(), 1)

    def test_write_limit_does_not_block_public_reads(self):
        key = self.key()
        for _ in range(20):
            self.assertEqual(self.save(key).status_code, 200)
        self.assertEqual(self.save(key).status_code, 429)
        self.assertEqual(self.client.get(self.url).json()["summary"]["count"], 1)

    def test_invalid_writes_leave_no_reviews(self):
        key = self.key()
        self.assertEqual(self.save({}).status_code, 403)
        self.assertEqual(self.save({"Authorization": "Bearer test"}).status_code, 400)
        for invalid in ({"rating": 0}, {"rating": 6}, {"rating": True}, {"text": " "},
                        {"text": "x" * 1001}, {"author": "a" * 41}, {"author": None}):
            self.assertEqual(self.save(key, self.data | invalid).status_code, 400)
        self.assertFalse(CommunityReview.objects.exists())
