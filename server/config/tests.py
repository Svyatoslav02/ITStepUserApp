from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase, override_settings
from django.utils.cache import has_vary_header

from .middleware import LocalDevelopmentCorsMiddleware


@override_settings(CORS_ALLOWED_ORIGINS=["http://localhost:8081"])
class LocalDevelopmentCorsMiddlewareTests(SimpleTestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.middleware = LocalDevelopmentCorsMiddleware(
            lambda request: HttpResponse(headers={"Vary": "Accept-Encoding"})
        )

    def test_responses_vary_by_origin(self):
        for origin in (None, "http://example.com", "http://localhost:8081"):
            with self.subTest(origin=origin):
                headers = {"HTTP_ORIGIN": origin} if origin else {}
                response = self.middleware(self.factory.get("/", **headers))

                self.assertTrue(has_vary_header(response, "Origin"))
                self.assertTrue(has_vary_header(response, "Accept-Encoding"))
                self.assertEqual(
                    response.get("Access-Control-Allow-Origin"),
                    origin if origin == "http://localhost:8081" else None,
                )

    def test_allowed_preflight_varies_by_origin(self):
        response = self.middleware(
            self.factory.options("/", HTTP_ORIGIN="http://localhost:8081")
        )

        self.assertEqual(response.status_code, 204)
        self.assertTrue(has_vary_header(response, "Origin"))
        self.assertEqual(response["Access-Control-Allow-Origin"], "http://localhost:8081")
