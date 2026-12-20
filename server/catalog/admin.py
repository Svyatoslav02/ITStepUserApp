from django.contrib import admin

from .models import Announcement, Category, City, CommunityReview, HistoryEntry, Hotel, Place


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ("title", "is_published", "published_at")
    list_filter = ("is_published",)
    search_fields = ("title", "message")


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "sort_order")
    search_fields = ("name",)
    ordering = ("sort_order", "name")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name_uk", "name_en", "sort_order")
    search_fields = ("id", "name_uk", "name_en")


class CatalogEntryAdmin(admin.ModelAdmin):
    list_display = ("legacy_id", "name", "city", "rating", "review_count")
    list_filter = ("city",)
    search_fields = ("name", "address", "description")
    ordering = ("city", "legacy_id")


@admin.register(Place)
class PlaceAdmin(CatalogEntryAdmin):
    list_filter = ("city", "category")


@admin.register(Hotel)
class HotelAdmin(CatalogEntryAdmin):
    pass


@admin.register(CommunityReview)
class CommunityReviewAdmin(admin.ModelAdmin):
    list_display = ("author", "place", "hotel", "rating", "updated_at")
    list_filter = ("rating",)
    search_fields = ("author", "text", "place__name", "hotel__name")
    list_select_related = ("place__city", "hotel__city")

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(HistoryEntry)
class HistoryEntryAdmin(admin.ModelAdmin):
    list_display = ("title", "city", "language", "sort_order")
    list_filter = ("city", "language")
    search_fields = ("title", "text")
    ordering = ("city", "language", "sort_order")
