from django.contrib import admin

from .models import Submission


@admin.register(Submission)
class SubmissionAdmin(admin.ModelAdmin):
    list_display = ("created_at", "topic", "status", "reply_contact", "city", "place_name", "rating")
    list_filter = ("status", "topic", "created_at")
    search_fields = ("reply_contact", "message", "place_name", "city", "address", "screen")
    date_hierarchy = "created_at"
    readonly_fields = ("id", "created_at", "updated_at", "topic", "reply_contact", "message", "rating", "screen", "place_name", "city", "address")
    fieldsets = (
        ("Опрацювання", {"fields": ("status", "staff_notes")}),
        ("Звернення", {"fields": ("id", "created_at", "updated_at", "topic", "reply_contact", "message")}),
        ("Додаткові дані", {"fields": ("rating", "screen", "place_name", "city", "address")}),
    )

    def has_add_permission(self, request):
        return False
