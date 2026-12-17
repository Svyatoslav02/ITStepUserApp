import uuid

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Submission(models.Model):
    class Topic(models.TextChoices):
        BUG = "bug", "Помилка"
        PLACE = "place", "Порадити місце"
        REVIEW = "review", "Відгук про застосунок"
        OTHER = "other", "Інше"

    class Status(models.TextChoices):
        NEW = "new", "Нове"
        IN_PROGRESS = "in_progress", "В роботі"
        RESOLVED = "resolved", "Опрацьоване"
        SPAM = "spam", "Спам"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    topic = models.CharField("тема", max_length=16, choices=Topic.choices)
    reply_contact = models.CharField("контакт для відповіді", max_length=254, blank=True)
    message = models.TextField("повідомлення", max_length=1000)
    screen = models.CharField("екран із помилкою", max_length=200, blank=True)
    place_name = models.CharField("назва місця", max_length=200, blank=True)
    city = models.CharField("місто", max_length=200, blank=True)
    address = models.CharField("адреса або орієнтир", max_length=200, blank=True)
    rating = models.PositiveSmallIntegerField("оцінка", null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(5)])
    status = models.CharField("статус", max_length=16, choices=Status.choices, default=Status.NEW, db_index=True)
    staff_notes = models.TextField("нотатки команди", blank=True)
    created_at = models.DateTimeField("надіслано", auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField("оновлено", auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        verbose_name = "звернення"
        verbose_name_plural = "звернення"
        constraints = [models.CheckConstraint(condition=models.Q(rating__isnull=True) | models.Q(rating__gte=1, rating__lte=5), name="feedback_rating_range")]

    def __str__(self):
        return f"{self.get_topic_display()} · {self.pk}"


class SubmissionRateLimit(models.Model):
    client_hash = models.CharField(max_length=64)
    window = models.PositiveBigIntegerField()
    count = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("client_hash", "window"), name="feedback_client_window")]
        indexes = [models.Index(fields=("window",), name="feedback_window_idx")]
