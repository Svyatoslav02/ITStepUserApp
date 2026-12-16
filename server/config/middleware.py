from django.conf import settings
from django.http import HttpResponse
from django.utils.cache import patch_vary_headers


class LocalDevelopmentCorsMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        origin = request.headers.get("Origin")

        allowed_origins = getattr(
            settings,
            "CORS_ALLOWED_ORIGINS",
            [],
        )

        is_allowed = origin in allowed_origins

        if request.method == "OPTIONS" and is_allowed:
            response = HttpResponse(status=204)
        else:
            response = self.get_response(request)

        if is_allowed:
            response["Access-Control-Allow-Origin"] = origin

            response["Access-Control-Allow-Methods"] = (
                "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            )

            response["Access-Control-Allow-Headers"] = (
                "Content-Type, Authorization, X-Requested-With"
            )

            patch_vary_headers(response, ["Origin"])

        return response
