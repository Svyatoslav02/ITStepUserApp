import json
from pathlib import Path
from urllib.parse import urlsplit

from django.core.management import call_command
from django.test import TestCase


class CatalogDataTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.catalog = json.loads(
            (Path(__file__).resolve().parents[1] / "data" / "city_data.json").read_text(encoding="utf-8")
        )
        call_command("seed_city_data")
        call_command("seed_city_data")

    def test_refreshing_frankivsk_preserves_user_reviews_and_loads_summaries_in_bulk(self):
        city = "Івано-Франківськ"
        params = {"city": city, "id": 1}
        url = "/api/community-reviews/"
        key = self.client.get(url, params).json()["newKey"]
        saved = self.client.post(
            url, {"rating": 5, "text": "Тест"}, content_type="application/json",
            headers={"Authorization": "Bearer " + key}, query_params=params,
        )
        self.assertEqual(saved.status_code, 200)
        call_command("seed_city_data")
        with self.assertNumQueries(2):
            places = self.client.get("/api/places/", {"city": city}).json()
        hotels = self.client.get("/api/hotels/", {"city": city}).json()
        self.assertGreaterEqual(len(places) + len(hotels), 100)
        self.assertEqual(len({item["name"] for item in places + hotels}), len(places) + len(hotels))
        record = next(place for place in places if place["id"] == 1)
        self.assertEqual(record["community"], {"count": 1, "rating": 5, "preview": "Тест"})

    def test_english_guides_keep_place_ids_photos_and_event_times(self):
        for city, guide in self.catalog["cities"].items():
            params = {"city": city, "lang": "en-GB"}
            history = self.client.get("/api/history/", params).json()
            events = self.client.get("/api/city-content/", params).json()["events"]
            self.assertEqual(len(history), len(guide["history"]["uk"]))
            self.assertEqual([event["startsAt"] for event in events],
                             [event["startsAt"] for event in guide["events"]["uk"]])
            for item in history + events:
                self.assertNotRegex(item["title"] + (item.get("text") or item["description"]), r"[А-Яа-яієїІЄЇ]")
            for section in ("places", "hotels"):
                path = f"/api/{section}/"
                original = self.client.get(path, {"city": city}).json()
                localized = self.client.get(path, params).json()
                self.assertEqual([row["id"] for row in original], [row["id"] for row in localized])
                for uk, en in zip(original, localized):
                    with self.subTest(city=city, place=uk["id"]):
                        self.assertNotIn("translations", en)
                        self.assertNotIn("translations", uk)
                        self.assertEqual(uk["photos"], en["photos"])
                        self.assertEqual(len(en["photos"]), len(set(en["photos"])))
                        self.assertEqual(en["coordinates"], uk["coordinates"])
                        for key in ("name", "summary", "description", "address", "workingHours"):
                            if uk.get(key):
                                self.assertTrue(en[key].strip())
                                self.assertNotRegex(en[key], r"[А-Яа-яієїІЄЇ]")
                        self.assertNotEqual(uk["description"], en["description"])
                        detail = self.client.get("/api/place/", {**params, "id": en["id"]}).json()
                        self.assertEqual(detail, en)

    def test_five_complete_city_guides_without_seeded_google_content(self):
        cities = self.client.get("/api/cities/").json()
        self.assertEqual([city["slug"] for city in cities], [
            "ivano-frankivsk", "kyiv", "lviv", "odesa", "chernivtsi",
        ])
        categories = {item["id"] for item in self.catalog["categories"]} - {"hotels"}
        for city in cities:
            name = city["name"]
            with self.subTest(city=name):
                guide = self.catalog["cities"][name]
                self.assertGreaterEqual(len(guide["places"]["uk"]), 20)
                self.assertEqual({p["category"] for p in guide["places"]["uk"]}, categories)
                self.assertGreaterEqual(len(guide["hotels"]["uk"]), 4)
                history = self.client.get("/api/history/", {"city": name}).json()
                self.assertGreaterEqual(len(history), 3)
                self.assertTrue(all(h["image"] and h["imageSource"] and h["imageCredit"] for h in history))
                content = self.client.get("/api/city-content/", {"city": name}).json()
                self.assertGreaterEqual(len(content["events"]), 3)
                self.assertCountEqual(
                    [(event["id"], event["description"]) for event in content["events"]],
                    [(event["id"], event["description"]) for event in guide["events"]["uk"]],
                )
                for event in content["events"]:
                    self.assertTrue(event["description"].strip(), event["id"])
                self.assertEqual(content["coordinates"], city["coordinates"])
                for item in guide["places"]["uk"] + guide["hotels"]["uk"]:
                    self.assertFalse(item.get("reviews"))
                    self.assertIsNone(item["rating"])
                    self.assertEqual(item["reviewCount"], 0)

    def test_every_location_can_be_listed_and_opened_after_reseeding(self):
        categories = {item["id"] for item in self.client.get("/api/categories/").json()}
        for city, source in self.catalog["cities"].items():
            seen = set()
            for section in ("places", "hotels"):
                rows = self.client.get(f"/api/{section}/", {"city": city}).json()
                records = {item["id"]: item for item in source[section]["uk"]}
                self.assertCountEqual([row["id"] for row in rows], records.keys())
                for row in rows:
                    with self.subTest(city=city, section=section, place_id=row["id"]):
                        self.assertNotIn(row["id"], seen)
                        seen.add(row["id"])
                        self.assertIn(row["category"], categories)
                        if section == "hotels":
                            self.assertIn(row["accommodationType"], {"hotel", "motel", "hostel"})
                        for field in ("name", "address", "summary", "description"):
                            self.assertTrue(row[field].strip(), field)
                            self.assertEqual(row[field], records[row["id"]][field])
                        self.assertNotEqual(row["summary"].strip(), row["description"].strip())
                        self.assertTrue(row["photos"])
                        self.assertEqual(len(row["photos"]), len(set(row["photos"])))
                        sources = row.get("photoSources", {})
                        self.assertEqual(set(sources), set(row["photos"][1:]))
                        for source_url in sources.values():
                            self.assertEqual(urlsplit(source_url).scheme, "https")
                            self.assertTrue(urlsplit(source_url).hostname)
                        for photo in row["photos"]:
                            url = urlsplit(photo)
                            self.assertEqual(url.scheme, "https")
                            self.assertTrue(url.hostname)
                        coords = row["coordinates"]
                        if coords is not None:
                            self.assertTrue(-90 <= coords["latitude"] <= 90)
                            self.assertTrue(-180 <= coords["longitude"] <= 180)
                        detail = self.client.get("/api/place/", {"city": city, "id": row["id"]})
                        self.assertEqual(detail.json(), row)
