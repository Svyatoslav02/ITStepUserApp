import hashlib
import json
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import City


@override_settings(OPENWEATHER_API_KEY="test-only")
@patch("catalog.weather.HTTPSConnection")
class WeatherTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.city = City.objects.create(
            name="Test city", slug="test-city",
            coordinates={"latitude": 49, "longitude": 24},
        )
        self.url = reverse("weather")

    def weather(self):
        return self.client.get(self.url, {"city": self.city.name})

    def test_missing_or_blocked_key_never_reaches_provider(self, connection):
        with self.settings(OPENWEATHER_API_KEY=""):
            self.assertEqual(self.weather().status_code, 503)
        fingerprint = hashlib.sha256(b"test-only").hexdigest()
        with patch("catalog.weather.LEAKED_KEY_SHA256", fingerprint):
            self.assertEqual(self.weather().status_code, 503)
        connection.assert_not_called()

    def test_only_catalog_cities_can_query_weather(self, connection):
        self.assertEqual(self.client.get(self.url).status_code, 400)
        self.assertEqual(self.client.get(self.url, {"city": "Missing"}).status_code, 404)
        connection.assert_not_called()

    def test_returns_only_weather_fields_and_caches_the_result(self, connection):
        response = connection.return_value.getresponse.return_value
        response.status = 200
        response.read.return_value = json.dumps({
            "main": {"temp": 0, "humidity": 80},
            "wind": {"speed": 2},
            "weather": [{"icon": "01d", "description": "ясно"}],
            "debug": "test-only",
        }).encode()
        for _ in range(2):
            self.assertEqual(self.weather().json(), {
                "temperature": 0, "humidity": 80, "windSpeed": 2,
                "icon": "01d", "description": "ясно",
            })
        connection.assert_called_once_with("api.openweathermap.org", timeout=5)
        connection.return_value.close.assert_called_once()

    def test_weather_is_cached_separately_by_language(self, connection):
        response = connection.return_value.getresponse.return_value
        response.status = 200
        for lang, description in (("uk", "ясно"), ("en", "clear sky")):
            response.read.return_value = json.dumps({
                "main": {"temp": 8, "humidity": 70},
                "wind": {"speed": 3},
                "weather": [{"icon": "01d", "description": description}],
            }).encode()
            result = self.client.get(self.url, {"city": self.city.name, "lang": lang})
            self.assertEqual(result.json()["description"], description)
            self.assertIn(f"lang={lang}", connection.return_value.request.call_args.args[1])
        self.assertEqual(self.weather().json()["description"], "ясно")
        self.assertEqual(connection.call_count, 2)

    def test_provider_failure_does_not_expose_credentials_or_retry_immediately(self, connection):
        connection.return_value.request.side_effect = TimeoutError("appid=test-only")
        for _ in range(2):
            response = self.weather()
            self.assertEqual(response.status_code, 503)
            self.assertNotIn(b"test-only", response.content)
        connection.assert_called_once()
