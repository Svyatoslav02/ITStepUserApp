from django.contrib import admin
from django.urls import path

from catalog import views
from feedback.views import submit as submit_feedback


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", views.health, name="health"),
    path("api/announcements/", views.announcements, name="announcements"),
    path("api/feedback/", submit_feedback, name="feedback-submit"),
    path("api/cities/", views.cities, name="cities"),
    path("api/categories/", views.categories, name="categories"),
    path("api/places/", views.places, name="places"),
    path("api/hotels/", views.hotels, name="hotels"),
    path("api/place/", views.place, name="place"),
    path("api/community-reviews/", views.guest_reviews, name="community-reviews"),
    path("api/place-reviews/", views.place_reviews, name="place-reviews"),
    path("api/history/", views.history, name="history"),
    path("api/city-content/", views.city_content, name="city-content"),
    path("api/weather/", views.weather, name="weather"),
]
