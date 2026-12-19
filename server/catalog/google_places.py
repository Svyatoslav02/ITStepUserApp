"""Resolve one catalog entry on demand. Never persist Google's review content."""

import json
import math
import re
from http.client import HTTPException, HTTPSConnection

from django.conf import settings
from django.core.cache import cache


FIELDS = ("displayName", "location", "googleMapsUri", "googleMapsLinks", "rating",
          "userRatingCount", "reviews", "attributions")
MAX_RESPONSE_BYTES = 512 * 1024


class ReviewsUnavailable(Exception):
    pass


def _query(path, fields, body=None):
    connection = HTTPSConnection("places.googleapis.com", timeout=6)
    try:
        connection.request(
            "POST" if body else "GET", path,
            body=json.dumps(body).encode() if body else None,
            headers={
                "Content-Type": "application/json",
                "X-Goog-Api-Key": settings.GOOGLE_PLACES_API_KEY,
                "X-Goog-FieldMask": ",".join(fields),
            },
        )
        response = connection.getresponse()
        if response.status != 200:
            raise ReviewsUnavailable
        raw = response.read(MAX_RESPONSE_BYTES + 1)
        if len(raw) > MAX_RESPONSE_BYTES:
            raise ReviewsUnavailable
        data = json.loads(raw)
        if not isinstance(data, dict):
            raise ReviewsUnavailable
        return data
    except (OSError, HTTPException, ValueError) as exc:
        raise ReviewsUnavailable from exc
    finally:
        connection.close()


def _point(coords):
    if not isinstance(coords, dict):
        return None
    lat, lon = coords.get("latitude"), coords.get("longitude")
    if (type(lat) in (int, float) and -90 <= lat <= 90
            and type(lon) in (int, float) and -180 <= lon <= 180):
        return {"latitude": lat, "longitude": lon}
    return None


def _place_id(entry):
    value = (entry.extra or {}).get("googlePlaceId")
    if isinstance(value, str) and re.fullmatch(r"[\w-]{1,255}", value, re.ASCII):
        return value
    return None


def reviews_enabled(entry):
    return bool(settings.GOOGLE_PLACES_API_KEY and (_point(entry.coordinates) or _place_id(entry)))


def _tokens(name):
    generic = {
        "готель", "хостел", "тц", "ресторан", "кафе", "міста", "імені", "ім", "парк", "музей",
        "готельний", "комплекс", "чернівецький", "львівський", "одеський", "київський", "hotel",
    }
    return set(re.findall(r"\w{2,}", name.casefold())) - generic


def _matches(entry, center, result):
    # A search location bias is only a hint. Reject namesakes and nearby businesses.
    location = _point(result.get("location"))
    display_name = result.get("displayName")
    name = display_name.get("text") if isinstance(display_name, dict) else None
    if not location or not isinstance(name, str):
        return False
    expected, found = _tokens(entry.name), _tokens(name)
    overlap = len(expected & found)
    if not overlap or overlap < min(2, len(expected), len(found)):
        return False
    dy = location["latitude"] - center["latitude"]
    dx = (location["longitude"] - center["longitude"]) * math.cos(math.radians(center["latitude"]))
    return math.hypot(dx, dy) * 111_320 <= 300


def fetch_reviews(entry):
    # An explicitly verified Place ID takes precedence for ambiguous names.
    place_id = _place_id(entry)
    if place_id:
        place = _query(f"/v1/places/{place_id}?languageCode=uk", FIELDS)
    else:
        center = _point(entry.coordinates)
        if not center:
            return None
        address = entry.address
        if entry.city.name.casefold() not in address.casefold():
            address = ", ".join(filter(None, [address, entry.city.name]))
        search = _query(
            "/v1/places:searchText", ["places." + field for field in FIELDS],
            {
                "textQuery": f"{entry.name}, {address}",
                "languageCode": "uk", "regionCode": "UA", "pageSize": 1,
                "locationBias": {"circle": {"center": center, "radius": 300}},
            },
        )
        matches = search.get("places") or []
        if not matches or not isinstance(matches, list) or not isinstance(matches[0], dict):
            return None
        place = matches[0]
        if not _matches(entry, center, place):
            return None

    display_name = place.get("displayName")
    if not isinstance(display_name, dict) or not isinstance(display_name.get("text"), str):
        return None
    reviews = place.get("reviews") or []
    links = place.get("googleMapsLinks") or {}
    attributions = place.get("attributions") or []
    if not isinstance(reviews, list) or not isinstance(links, dict) or not isinstance(attributions, list):
        raise ReviewsUnavailable
    return {
        "name": display_name["text"],
        "rating": place.get("rating"),
        "ratingCount": place.get("userRatingCount", 0),
        "url": links.get("reviewsUri") or place.get("googleMapsUri"),
        "attributions": [item for item in attributions if isinstance(item, dict) and item.get("provider")],
        "reviews": [
            item for item in reviews
            if isinstance(item, dict) and isinstance(item.get("authorAttribution"), dict)
            and item["authorAttribution"].get("displayName")
        ][:5],
    }


def within_request_limit():
    # Limit billable calls per minute per cache. No API response goes into the cache.
    key = "catalog:google-places:requests"
    if cache.add(key, 1, timeout=60):
        return True
    try:
        return cache.incr(key) <= 30
    except ValueError:  # counter expired just before incr()
        return cache.add(key, 1, timeout=60)
