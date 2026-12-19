"""Guest reviews use a separate random edit key for each device and place."""
import hashlib
import json
import re
import secrets

from django.core.cache import cache
from django.db.models import Avg, Count, OuterRef, Subquery
from django.http import JsonResponse

from .models import CommunityReview, Hotel

PAGE_SIZE = 5


def with_reviews(entries):
    target = "hotel" if entries.model is Hotel else "place"
    latest = CommunityReview.objects.filter(**{target: OuterRef("pk")})
    return entries.annotate(
        community_count=Count("community_reviews"),
        community_average=Avg("community_reviews__rating"),
        community_preview=Subquery(latest.values("text")[:1]),
    )


def _preview(value):
    if not value:
        return None
    line = " ".join(value.split())
    if len(line) <= 160:
        return line
    head = line[:160]
    # Keep whole words in list cards, with a fallback for a single long word.
    return (head.rsplit(" ", 1)[0] or head) + "…"


def summary(entry):
    return {
        "count": entry.community_count,
        "rating": round(entry.community_average, 1) if entry.community_count else None,
        "preview": _preview(entry.community_preview),
    }


def _public(review):
    return {
        "id": review.pk,
        "author": review.author,
        "text": review.text,
        "rating": review.rating,
        "updatedAt": review.updated_at.isoformat(),
    }


def _validated_fields(request):
    if request.content_type != "application/json" or len(request.body) > 16384:
        raise ValueError
    data = json.loads(request.body)
    if not isinstance(data, dict):
        raise ValueError
    rating = data.get("rating")
    if type(rating) is not int or not 1 <= rating <= 5:
        raise ValueError
    fields = {"rating": rating}
    for field, limit in (("author", 40), ("text", 1000)):
        value = data.get(field, "")
        if not isinstance(value, str) or len(value.strip()) > limit or "\x00" in value:
            raise ValueError
        fields[field] = value.strip()
        fields[field].encode("utf-8")
    if not fields["text"] or "\n" in fields["author"] or "\r" in fields["author"]:
        raise ValueError
    return fields


def respond(request, entry):
    offset = request.GET.get("offset", "0")
    if not re.fullmatch("[0-9]{1,8}", offset):
        return JsonResponse({"error": "Хибний номер сторінки."}, status=400)
    start = int(offset)
    key = request.headers.get("Authorization", "")
    if key and not re.fullmatch(r"Bearer [A-Za-z0-9_-]{43}", key):
        return JsonResponse({"error": "Некоректний ключ відгуку."}, status=400)
    digest = hashlib.sha256(key[7:].encode()).hexdigest() if key else None
    reviews = entry.community_reviews
    if request.method != "GET":
        if not digest:
            return JsonResponse({"error": "Потрібен ключ відгуку."}, status=403)
        bucket = f"review-writes:{request.META.get('REMOTE_ADDR', '')}"
        try:
            writes = 1 if cache.add(bucket, 1, timeout=60) else cache.incr(bucket)
        except ValueError:  # The counter expired between add and incr.
            writes = 1
        if writes > 20:
            return JsonResponse({"error": "Повторіть спробу за хвилину."}, status=429)
        if request.method == "DELETE":
            reviews.filter(owner_digest=digest).delete()
        else:
            try:
                fields = _validated_fields(request)
            except (ValueError, RecursionError):
                return JsonResponse({"error": "Перевірте оцінку, ім’я та текст відгуку."}, status=400)
            reviews.update_or_create(owner_digest=digest, defaults=fields)
        entry = with_reviews(type(entry).objects.all()).get(pk=entry.pk)

    mine = reviews.filter(owner_digest=digest).first() if digest else None
    others = reviews.exclude(pk=mine.pk) if mine else reviews.all()
    page = list(others[start:start + PAGE_SIZE + 1])
    data = {
        "summary": summary(entry),
        "mine": _public(mine) if mine else None,
        "reviews": [_public(review) for review in page[:PAGE_SIZE]],
        "nextOffset": start + PAGE_SIZE if len(page) > PAGE_SIZE else None,
    }
    # Issue a fresh unused key only. Never expose a review's existing credential.
    if not digest:
        data["newKey"] = secrets.token_urlsafe(32)
    return JsonResponse(data)
