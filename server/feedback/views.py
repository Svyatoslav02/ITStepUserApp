import json
import logging

from django.conf import settings
from django.core.exceptions import RequestDataTooBig, ValidationError
from django.db import DatabaseError
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .forms import SubmissionForm, parse_submission
from .services import SubmissionConflict, SubmissionThrottled, save_submission

logger = logging.getLogger(__name__)


@csrf_exempt
@require_POST
def submit(request):
    origin = request.headers.get("Origin")
    if origin and origin not in settings.CORS_ALLOWED_ORIGINS and origin != f"{request.scheme}://{request.get_host()}":
        return JsonResponse({"error": "Джерело запиту не дозволене."}, status=403)
    if request.content_type != "application/json":
        return JsonResponse({"error": "Надішліть дані у форматі JSON."}, status=415)
    try:
        if len(request.body) > 16384:
            raise RequestDataTooBig
        payload = json.loads(request.body)
        data = parse_submission(payload)
    except RequestDataTooBig:
        return JsonResponse({"error": "Повідомлення завелике."}, status=413)
    except (ValueError, UnicodeDecodeError, RecursionError, ValidationError):
        return JsonResponse({"error": "Перевірте формат і поля повідомлення."}, status=400)

    form = SubmissionForm(data)
    if not form.is_valid():
        return JsonResponse({"error": "Перевірте заповнені поля.", "errors": {key: list(value) for key, value in form.errors.items()}}, status=400)
    try:
        submission, created = save_submission(form.cleaned_data, request.META.get("REMOTE_ADDR"))
    except SubmissionConflict:
        return JsonResponse({"error": "Це повідомлення вже було надіслано з іншими даними."}, status=409)
    except SubmissionThrottled:
        response = JsonResponse({"error": "Забагато звернень. Спробуйте трохи пізніше."}, status=429)
        response["Retry-After"] = str(settings.FEEDBACK_RATE_WINDOW_SECONDS)
        return response
    except DatabaseError:
        logger.error("Feedback storage is unavailable")
        return JsonResponse({"error": "Не вдалося зберегти звернення. Спробуйте ще раз."}, status=503)
    response = JsonResponse({"id": str(submission.pk)}, status=201 if created else 200)
    response["Cache-Control"] = "no-store"
    return response
