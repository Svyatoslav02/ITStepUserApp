from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from .models import Announcement


class AnnouncementFeedTests(TestCase):
    def test_only_published_announcements_are_returned_newest_first(self):
        now = timezone.now()
        Announcement.objects.create(title="Draft", message="Hidden")
        Announcement.objects.create(
            title="Scheduled", message="Hidden for now", is_published=True,
            published_at=now + timedelta(days=1),
        )
        older = Announcement.objects.create(
            title="Old", message="Still visible", is_published=True,
            published_at=now - timedelta(days=1),
        )
        newest = Announcement.objects.create(title="New", message="Visible", is_published=True)

        response = self.client.get(reverse("announcements"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [(item["id"], item["message"]) for item in response.json()["announcements"]],
            [(newest.id, "Visible"), (older.id, "Still visible")],
        )
        self.assertEqual(self.client.post(reverse("announcements"), {}).status_code, 405)
