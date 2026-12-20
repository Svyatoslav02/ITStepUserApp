from django.db import models
from django.utils import timezone


class Announcement(models.Model):
    title = models.CharField("заголовок", max_length=120)
    message = models.TextField("текст", max_length=3000)
    is_published = models.BooleanField("опубліковано", default=False)
    published_at = models.DateTimeField("показувати з", default=timezone.now)

    class Meta:
        verbose_name = "оголошення"
        verbose_name_plural = "оголошення"
        ordering = ("-published_at", "-id")

    def __str__(self):
        return self.title


class City(models.Model):
    name = models.CharField("назва", max_length=120, unique=True)
    slug = models.SlugField("адреса", max_length=140, unique=True)
    coordinates = models.JSONField("координати", null=True, blank=True)
    weather = models.JSONField("дані погоди", default=dict, blank=True)
    events = models.JSONField("події", default=dict, blank=True)
    sort_order = models.PositiveSmallIntegerField("порядок", default=0)

    class Meta:
        ordering = ("sort_order", "name")
        verbose_name = "місто"
        verbose_name_plural = "міста"

    def __str__(self):
        return self.name


class Category(models.Model):
    id = models.SlugField("ідентифікатор", max_length=64, primary_key=True)
    name_uk = models.CharField("назва українською", max_length=80)
    name_en = models.CharField("назва англійською", max_length=80)
    icon = models.CharField("іконка", max_length=80)
    sort_order = models.PositiveSmallIntegerField("порядок", default=0)

    class Meta:
        ordering = ("sort_order", "id")
        verbose_name = "категорія"
        verbose_name_plural = "категорії"

    def __str__(self):
        return self.name_uk


class CatalogEntry(models.Model):
    city = models.ForeignKey(City, on_delete=models.CASCADE)
    legacy_id = models.PositiveIntegerField("ID у застосунку")
    name = models.CharField("назва", max_length=240)
    description = models.TextField("опис", blank=True)
    rating = models.DecimalField("рейтинг", max_digits=3, decimal_places=1, null=True, blank=True)
    review_count = models.PositiveIntegerField("кількість відгуків", default=0)
    address = models.CharField("адреса", max_length=500, blank=True)
    coordinates = models.JSONField("координати", null=True, blank=True)
    contacts = models.JSONField("контакти", null=True, blank=True)
    working_hours = models.JSONField("години роботи", null=True, blank=True)
    photos = models.JSONField("фото", default=list, blank=True)
    extra = models.JSONField("додаткові дані", default=dict, blank=True)

    class Meta:
        abstract = True
        ordering = ("legacy_id",)

    def __str__(self):
        return f"{self.name} ({self.city})"


class Place(CatalogEntry):
    category = models.CharField("категорія", max_length=64, blank=True, db_index=True)

    class Meta(CatalogEntry.Meta):
        abstract = False
        constraints = [models.UniqueConstraint(fields=("city", "legacy_id"), name="unique_place_id_per_city")]
        verbose_name = "місце"
        verbose_name_plural = "місця"


class Hotel(CatalogEntry):
    class Meta(CatalogEntry.Meta):
        abstract = False
        constraints = [models.UniqueConstraint(fields=("city", "legacy_id"), name="unique_hotel_id_per_city")]
        verbose_name = "готель"
        verbose_name_plural = "готелі"


class CommunityReview(models.Model):
    place = models.ForeignKey(Place, null=True, blank=True, on_delete=models.CASCADE, related_name="community_reviews")
    hotel = models.ForeignKey(Hotel, null=True, blank=True, on_delete=models.CASCADE, related_name="community_reviews")
    owner_digest = models.CharField(max_length=64, editable=False)
    author = models.CharField("ім’я", max_length=40, blank=True)
    rating = models.PositiveSmallIntegerField("оцінка")
    text = models.TextField("текст", max_length=1000)
    updated_at = models.DateTimeField("оновлено", auto_now=True)

    class Meta:
        verbose_name = "відгук"
        verbose_name_plural = "відгуки"
        ordering = ("-updated_at", "-pk")
        constraints = [
            models.CheckConstraint(
                condition=(models.Q(place__isnull=False, hotel__isnull=True)
                           | models.Q(place__isnull=True, hotel__isnull=False)),
                name="review_has_one_target",
            ),
            models.CheckConstraint(condition=models.Q(rating__range=(1, 5)), name="review_rating_range"),
            models.UniqueConstraint(fields=("place", "owner_digest"), name="one_review_per_place"),
            models.UniqueConstraint(fields=("hotel", "owner_digest"), name="one_review_per_hotel"),
        ]

    def __str__(self):
        return f"{self.author or 'Гість'} · {self.place or self.hotel}"


class HistoryEntry(models.Model):
    city = models.ForeignKey(City, on_delete=models.CASCADE, related_name="history")
    language = models.CharField("мова", max_length=8, default="uk")
    sort_order = models.PositiveSmallIntegerField("порядок", default=0)
    title = models.CharField("заголовок", max_length=240)
    text = models.TextField("текст", blank=True)
    image = models.URLField("зображення", max_length=1000, blank=True)
    image_credit = models.CharField("автор фото", max_length=500, blank=True)
    image_source = models.URLField("джерело фото", max_length=1000, blank=True)
    extra = models.JSONField("додаткові дані", default=dict, blank=True)

    class Meta:
        ordering = ("sort_order", "id")
        constraints = [models.UniqueConstraint(fields=("city", "language", "sort_order"), name="unique_history_order_per_city_language")]
        verbose_name = "історичний факт"
        verbose_name_plural = "історія міст"

    def __str__(self):
        return f"{self.title} ({self.city})"
