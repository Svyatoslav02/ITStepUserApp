from django.contrib import admin

from .models import Category, City, HistoryEntry, Hotel, Place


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


@admin.register(HistoryEntry)
class HistoryEntryAdmin(admin.ModelAdmin):
    list_display = ("title", "city", "language", "sort_order")
    list_filter = ("city", "language")
    search_fields = ("title", "text")
    ordering = ("city", "language", "sort_order")
