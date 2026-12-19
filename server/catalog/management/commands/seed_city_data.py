import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from catalog.models import Category, City, HistoryEntry, Hotel, Place


SLUGS = {
    "Івано-Франківськ": "ivano-frankivsk",
    "Київ": "kyiv",
    "Львів": "lviv",
    "Одеса": "odesa",
    "Чернівці": "chernivtsi",
}
LOCATION_FIELDS = {
    "id", "name", "title", "category", "type", "description", "rating", "reviewCount",
    "address", "coordinates", "contacts", "workingHours", "photos", "image",
}
HISTORY_FIELDS = {"title", "text", "image", "imageCredit", "imageSource"}


def localized_items(value):
    return value if isinstance(value, dict) else {"uk": value or []}


def entry_defaults(raw, hotel=False):
    photos = raw.get("photos") or ([raw["image"]] if raw.get("image") else [])
    defaults = {
        "name": raw.get("name") or raw.get("title") or "Місце без назви",
        "description": raw.get("description") or "",
        "rating": raw.get("rating"),
        "review_count": raw.get("reviewCount") if raw.get("reviewCount") is not None else len(raw.get("reviews") or []),
        "address": raw.get("address") or "",
        "coordinates": raw.get("coordinates"),
        "contacts": raw.get("contacts"),
        "working_hours": raw.get("workingHours"),
        "photos": photos,
        "extra": {key: value for key, value in raw.items() if key not in LOCATION_FIELDS},
    }

    if not hotel:
        defaults["category"] = raw.get("category") or raw.get("type") or ""

    else:
        defaults["extra"]["accommodationType"] = (
            raw.get("category") or raw.get("type") or "hotel"
        )

    return defaults


class Command(BaseCommand):
    help = "Import the existing city catalog into the database. Safe to run again to refresh entries."

    @transaction.atomic
    def handle(self, *args, **options):
        data_path = Path(__file__).resolve().parents[3] / "data" / "city_data.json"
        payload = json.loads(data_path.read_text(encoding="utf-8"))

        for order, item in enumerate(payload["categories"]):
            Category.objects.update_or_create(
                id=item["id"],
                defaults={
                    "name_uk": item["uk"],
                    "name_en": item["en"],
                    "icon": item["icon"],
                    "sort_order": order,
                },
            )

        for city_order, (city_name, source) in enumerate(payload["cities"].items()):
            city, _ = City.objects.update_or_create(
                name=city_name,
                defaults={
                    "slug": SLUGS.get(city_name, city_name.lower().replace(" ", "-")),
                    "coordinates": payload.get("coordinates", {}).get(city_name),
                    "weather": source.get("weather") or {},
                    "events": source.get("events") or {},
                    "sort_order": city_order,
                },
            )
            self._import_locations(city, source.get("places"), Place, hotel=False)
            self._import_locations(city, source.get("hotels"), Hotel, hotel=True)
            self._import_history(city, source.get("history"))

        self.stdout.write(self.style.SUCCESS(f"Imported {len(payload['cities'])} cities and their catalog data."))

    def _import_locations(self, city, source, model, hotel):
        seen_ids = []
        for language_rows in localized_items(source).values():
            for raw in language_rows or []:
                legacy_id = int(raw["id"])
                seen_ids.append(legacy_id)
                model.objects.update_or_create(
                    city=city,
                    legacy_id=legacy_id,
                    defaults=entry_defaults(raw, hotel=hotel),
                )
        model.objects.filter(city=city).exclude(legacy_id__in=seen_ids).delete()

    def _import_history(self, city, source):
        seen_ids = []
        for language, rows in localized_items(source).items():
            for order, raw in enumerate(rows or []):
                entry, _ = HistoryEntry.objects.update_or_create(
                    city=city,
                    language=language,
                    sort_order=order,
                    defaults={
                        "title": raw.get("title") or "Історія міста",
                        "text": raw.get("text") or "",
                        "image": raw.get("image") or "",
                        "image_credit": raw.get("imageCredit") or "",
                        "image_source": raw.get("imageSource") or "",
                        "extra": {key: value for key, value in raw.items() if key not in HISTORY_FIELDS},
                    },
                )
                seen_ids.append(entry.pk)
        HistoryEntry.objects.filter(city=city).exclude(pk__in=seen_ids).delete()
