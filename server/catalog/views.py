from django.http import Http404, JsonResponse
from django.utils import timezone
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from . import community_reviews

from .google_places import ReviewsUnavailable, fetch_reviews, reviews_enabled, within_request_limit
from .models import Announcement, Category, City, HistoryEntry, Hotel, Place
from .weather import current_weather


@never_cache
@require_GET
def announcements(request):
    published = Announcement.objects.filter(is_published=True, published_at__lte=timezone.now())
    return JsonResponse({"announcements": list(published.values("id", "title", "message", "published_at")[:50])})


def _language(request):
    return "en" if request.GET.get("lang", "uk").lower().startswith("en") else "uk"


def _city(request):
    city_key = request.GET.get("city", "").strip()
    if not city_key:
        return None
    try:
        return City.objects.get(name__iexact=city_key)
    except City.DoesNotExist as exc:
        raise Http404("Місто не знайдено") from exc


def _localized(value, language):
    if not isinstance(value, dict):
        return value
    return value.get(language, value.get("uk"))


def _entry_payload(entry, language, *, hotel=False):
    payload = dict(entry.extra or {})
    payload.update({
        "id": entry.legacy_id,
        "name": entry.name,
        "category": "hotels" if hotel else entry.category,
        "description": entry.description,
        "rating": float(entry.rating) if entry.rating is not None else None,
        "reviewCount": entry.review_count,
        "community": community_reviews.summary(entry),
        "googleReviewsEnabled": reviews_enabled(entry),
        "address": entry.address,
        "coordinates": entry.coordinates,
        "contacts": entry.contacts,
        "workingHours": entry.working_hours,
        "photos": entry.photos or [],
    })
    translations = payload.pop("translations", {})
    localized = translations.get(language, {})
    # Never translate identifiers, coordinates, ratings or user-generated reviews.
    for field in ("name", "description", "summary", "address", "workingHours", "contacts", "imageCredit"):
        if localized.get(field):
            payload[field] = localized[field]
    return payload


@require_GET
def health(_request):
    return JsonResponse({"status": "ok"})


@require_GET
def cities(_request):
    data = [
        {
            "id": city.pk,
            "name": city.name,
            "slug": city.slug,
            "coordinates": city.coordinates,
        }
        for city in City.objects.all()
    ]
    return JsonResponse(data, safe=False)


@require_GET
def categories(request):
    language = _language(request)
    data = [
        {"id": category.pk, "icon": category.icon, "name": category.name_en if language == "en" else category.name_uk}
        for category in Category.objects.all()
    ]
    return JsonResponse(data, safe=False)


@require_GET
def places(request):
    city = _city(request)
    if city is None:
        return JsonResponse({"error": "Потрібно вказати місто."}, status=400)
    language = _language(request)
    entries = community_reviews.with_reviews(Place.objects.filter(city=city))
    return JsonResponse([_entry_payload(item, language) for item in entries], safe=False)


@require_GET
def hotels(request):
    city = _city(request)
    if city is None:
        return JsonResponse({"error": "Потрібно вказати місто."}, status=400)
    language = _language(request)
    entries = community_reviews.with_reviews(Hotel.objects.filter(city=city))
    return JsonResponse([_entry_payload(item, language, hotel=True) for item in entries], safe=False)


def _find_entry(request):
    city = _city(request)
    raw_id = request.GET.get("id", "")
    if city is None or not raw_id.isascii() or not raw_id.isdigit() or len(raw_id) > 10:
        raise ValueError
    for model in (Place, Hotel):
        entries = model.objects.filter(city=city, legacy_id=int(raw_id))
        entry = community_reviews.with_reviews(entries).first()
        if entry:
            return entry
    return None


@require_GET
def place(request):
    try:
        entry = _find_entry(request)
    except ValueError:
        return JsonResponse({"error": "Потрібно вказати місто та коректний ID місця."}, status=400)
    if entry is None:
        return JsonResponse(None, safe=False)
    return JsonResponse(_entry_payload(entry, _language(request), hotel=isinstance(entry, Hotel)))


# No cookies or session authentication. Only the per-entry bearer key can edit a review.
@csrf_exempt
@never_cache
@require_http_methods(["GET", "POST", "DELETE"])
def guest_reviews(request):
    try:
        entry = _find_entry(request)
    except ValueError:
        return JsonResponse({"error": "Вкажіть місто та місце."}, status=400)
    if entry is None:
        return JsonResponse({"error": "Місце не знайдено."}, status=404)
    return community_reviews.respond(request, entry)


@never_cache
@require_GET
def place_reviews(request):
    try:
        entry = _find_entry(request)
    except ValueError:
        return JsonResponse({"error": "Потрібно вказати місто та коректний ID місця."}, status=400)
    if entry is None:
        return JsonResponse({"error": "Місце не знайдено."}, status=404)
    if not reviews_enabled(entry):
        return JsonResponse({"place": None})
    if not within_request_limit():
        return JsonResponse({"error": "Спробуйте ще раз за хвилину."}, status=429)
    try:
        return JsonResponse({"place": fetch_reviews(entry)})
    except ReviewsUnavailable:
        return JsonResponse({"error": "Відгуки тимчасово недоступні."}, status=503)


@require_GET
def history(request):
    city = _city(request)
    if city is None:
        return JsonResponse({"error": "Потрібно вказати місто."}, status=400)
    language = _language(request)
    entries = HistoryEntry.objects.filter(city=city, language=language)
    if language != "uk" and not entries.exists():
        entries = HistoryEntry.objects.filter(city=city, language="uk")
    data = []
    for entry in entries:
        payload = dict(entry.extra or {})
        payload.update({
            "title": entry.title,
            "text": entry.text,
            "image": entry.image,
            "imageCredit": entry.image_credit,
            "imageSource": entry.image_source,
        })
        data.append(payload)
    return JsonResponse(data, safe=False)


@require_GET
def city_content(request):
    city = _city(request)
    if city is None:
        return JsonResponse({"error": "Потрібно вказати місто."}, status=400)
    return JsonResponse({
        "coordinates": city.coordinates,
        "weather": _localized(city.weather, _language(request)),
        "events": _localized(city.events, _language(request)) or [],
    })


@require_GET
def weather(request):
    city = _city(request)
    if city is None:
        return JsonResponse({"error": "Потрібно вказати місто."}, status=400)

    data = current_weather(city, _language(request))
    if data is None:
        return JsonResponse({"error": "Погода тимчасово недоступна."}, status=503)
    return JsonResponse(data)
