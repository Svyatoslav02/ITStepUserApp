import hashlib
import json
import math
from http.client import HTTPException, HTTPSConnection
from urllib.parse import urlencode

from django.conf import settings
from django.core.cache import cache


# Reject the historical key even if an old .env is copied to the server.
LEAKED_KEY_SHA256 = "832065bfa6a7a40246b7fdd7b7e908a4ac8da3ea221a054c2c20a6034a893594"


def _number(value):
    return type(value) in (int, float) and math.isfinite(value)


def _fetch_weather(latitude, longitude, key, language="uk"):
    query = urlencode({
        "lat": latitude, "lon": longitude, "units": "metric", "lang": language, "appid": key,
    })
    # Keep the authenticated request on this host and never forward provider errors.
    connection = HTTPSConnection("api.openweathermap.org", timeout=5)
    try:
        connection.request("GET", f"/data/2.5/weather?{query}")
        response = connection.getresponse()
        if response.status != 200:
            return None
        data = json.load(response)
        temperature = data["main"]["temp"]
        humidity = data["main"]["humidity"]
        wind_speed = data["wind"]["speed"]
        condition = data["weather"][0]
        if not all(_number(value) for value in (temperature, humidity, wind_speed)):
            return None
        if not isinstance(condition["icon"], str) or not isinstance(condition["description"], str):
            return None
        return {
            "temperature": temperature,
            "humidity": humidity,
            "windSpeed": wind_speed,
            "icon": condition["icon"],
            "description": condition["description"],
        }
    except (OSError, HTTPException, ValueError, KeyError, IndexError, TypeError, OverflowError):
        return None
    finally:
        connection.close()


def current_weather(city, language="uk"):
    key = settings.OPENWEATHER_API_KEY
    if not key or hashlib.sha256(key.lower().encode()).hexdigest() == LEAKED_KEY_SHA256:
        return None

    coords = city.coordinates
    if not isinstance(coords, dict):
        return None
    latitude, longitude = coords.get("latitude"), coords.get("longitude")
    if not _number(latitude) or not -90 <= latitude <= 90:
        return None
    if not _number(longitude) or not -180 <= longitude <= 180:
        return None

    # Only catalog cities can spend the quota. Limit retries even during an outage.
    cache_key = f"weather:{language}:{city.pk}:{latitude}:{longitude}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached
    if not cache.add(f"{cache_key}:request", True, timeout=10):
        return None

    result = _fetch_weather(latitude, longitude, key, language)
    if result is not None:
        cache.set(cache_key, result, timeout=600)
    return result
