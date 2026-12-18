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

    def test_every_location_can_be_listed_and_opened_after_reseeding(self):
        categories = {item["id"] for item in self.client.get("/api/categories/").json()}
        for city, source in self.catalog["cities"].items():
            seen = set()
            for section in ("places", "hotels"):
                rows = self.client.get(f"/api/{section}/", {"city": city}).json()
                self.assertCountEqual(
                    [row["id"] for row in rows],
                    [row["id"] for row in source[section]["uk"]],
                )
                for row in rows:
                    with self.subTest(city=city, section=section, place_id=row["id"]):
                        self.assertNotIn(row["id"], seen)
                        seen.add(row["id"])
                        self.assertIn(row["category"], categories)
                        if section == "hotels":
                            self.assertIn(row["accommodationType"], {"hotel", "motel", "hostel"})
                        for field in ("name", "address", "description"):
                            self.assertTrue(row[field].strip(), field)
                        self.assertTrue(row["photos"])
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
