import time

from django.conf import settings
from django.db.models import F
from django.utils.crypto import salted_hmac

from .models import Submission, SubmissionRateLimit


class SubmissionConflict(Exception):
    pass


class SubmissionThrottled(Exception):
    pass


def save_submission(data, client_address):
    values = {key: value for key, value in data.items() if key != "submission_id"}
    existing = Submission.objects.filter(pk=data["submission_id"]).first()
    if existing:
        if any(getattr(existing, key) != value for key, value in values.items()):
            raise SubmissionConflict
        return existing, False

    window_seconds = settings.FEEDBACK_RATE_WINDOW_SECONDS
    window = int(time.time()) // window_seconds
    client_hash = salted_hmac("feedback-client", client_address or "unknown", algorithm="sha256").hexdigest()
    counter, _ = SubmissionRateLimit.objects.get_or_create(client_hash=client_hash, window=window)
    allowed = SubmissionRateLimit.objects.filter(pk=counter.pk, count__lt=settings.FEEDBACK_RATE_LIMIT).update(count=F("count") + 1)
    if not allowed:
        raise SubmissionThrottled
    SubmissionRateLimit.objects.filter(window__lt=window - max(1, 86400 // window_seconds)).delete()

    submission, created = Submission.objects.get_or_create(pk=data["submission_id"], defaults=values)
    if not created and any(getattr(submission, key) != value for key, value in values.items()):
        raise SubmissionConflict
    return submission, created
