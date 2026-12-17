import json
import uuid
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import OperationalError
from django.test import Client, TestCase, override_settings
from django.urls import reverse

from .models import Submission, SubmissionRateLimit


class SubmissionTests(TestCase):
    def payload(self, **changes):
        return {"submissionId": str(uuid.uuid4()), "topic": "other", "replyContact": "user@example.com", "message": "Повідомлення для команди.", **changes}

    def post(self, payload, **headers):
        return self.client.post(reverse("feedback-submit"), data=json.dumps(payload), content_type="application/json", **headers)

    def test_saves_each_topic_with_structured_fields(self):
        cases = [
            {"topic": "other"},
            {"topic": "bug", "screen": " План "},
            {"topic": "place", "place": {"name": " Парк ", "city": " Київ ", "address": " Біля річки "}},
            {"topic": "review", "rating": 4},
        ]
        for changes in cases:
            with self.subTest(topic=changes["topic"]):
                payload = self.payload(**changes)
                response = self.post(payload)
                self.assertEqual(response.status_code, 201)
                self.assertEqual(response.json(), {"id": payload["submissionId"]})
        self.assertEqual(Submission.objects.count(), 4)
        self.assertEqual(Submission.objects.get(topic="bug").screen, "План")
        place = Submission.objects.get(topic="place")
        self.assertEqual((place.place_name, place.city, place.address), ("Парк", "Київ", "Біля річки"))
        review = Submission.objects.get(topic="review")
        self.assertEqual(review.reply_contact, "")
        self.assertEqual(review.rating, 4)
        self.assertEqual(review.status, Submission.Status.NEW)

    def test_review_does_not_require_contact(self):
        payload = self.payload(topic="review", rating=5)
        del payload["replyContact"]
        self.assertEqual(self.post(payload).status_code, 201)

    def test_validates_topic_specific_required_fields_and_lengths(self):
        cases = [
            {"message": "short"}, {"message": "x" * 1001}, {"message": " " * 20},
            {"topic": "unknown"}, {"replyContact": "bad email"}, {"replyContact": ""},
            {"replyContact": "x" * 255}, {"topic": "review"},
            {"topic": "review", "rating": 0}, {"topic": "review", "rating": 6},
            {"topic": "review", "rating": True}, {"topic": "review", "rating": "4"},
            {"topic": "review", "rating": 4.5}, {"topic": "place", "place": {}},
            {"topic": "place", "place": {"name": "Park"}},
            {"topic": "place", "place": {"name": "x" * 201, "city": "Київ"}},
            {"submissionId": "invalid"}, {"message": "Hello\u0000 world"},
        ]
        for changes in cases:
            with self.subTest(changes=changes):
                self.assertEqual(self.post(self.payload(**changes)).status_code, 400)
        self.assertFalse(Submission.objects.exists())

    def test_rejects_unknown_fields_and_wrong_json_types(self):
        for payload in [[], None, "text", self.payload(status="resolved"), self.payload(message=[]), self.payload(place=[]), self.payload(place={"city": 1}), self.payload(place={"extra": "x"})]:
            with self.subTest(payload=payload):
                self.assertEqual(self.post(payload).status_code, 400)

    def test_accepts_phone_contact(self):
        self.assertEqual(self.post(self.payload(replyContact="+380 (99) 123-45-67")).status_code, 201)

    def test_ignores_irrelevant_details(self):
        response = self.post(self.payload(screen="Screen", rating=4, place={"name": "Park", "city": "City"}))
        self.assertEqual(response.status_code, 201)
        submission = Submission.objects.get()
        self.assertEqual((submission.screen, submission.place_name, submission.city, submission.rating), ("", "", "", None))

    def test_retry_returns_receipt_without_duplicate_or_contact_disclosure(self):
        payload = self.payload()
        self.assertEqual(self.post(payload).status_code, 201)
        response = self.post(payload)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"id": payload["submissionId"]})
        self.assertEqual(Submission.objects.count(), 1)
        self.assertEqual(SubmissionRateLimit.objects.get().count, 1)

    def test_same_id_cannot_overwrite_another_message(self):
        payload = self.payload()
        self.post(payload)
        self.assertEqual(self.post({**payload, "message": "Changed message"}).status_code, 409)
        self.assertEqual(Submission.objects.get().message, payload["message"])

    @override_settings(FEEDBACK_RATE_LIMIT=2)
    def test_rate_limit_is_shared_in_database_and_does_not_block_receipt_retry(self):
        first = self.payload()
        self.assertEqual(self.post(first).status_code, 201)
        self.assertEqual(self.post(self.payload()).status_code, 201)
        response = self.post(self.payload())
        self.assertEqual(response.status_code, 429)
        self.assertIn("Retry-After", response)
        self.assertEqual(self.post(first).status_code, 200)
        self.assertEqual(self.post(self.payload(), REMOTE_ADDR="192.0.2.10").status_code, 201)
        self.assertNotIn("192.0.2.10", list(SubmissionRateLimit.objects.values_list("client_hash", flat=True)))

    @override_settings(FEEDBACK_RATE_LIMIT=1)
    def test_quota_resets_in_next_window(self):
        with patch("feedback.services.time.time", return_value=1800000000):
            self.assertEqual(self.post(self.payload()).status_code, 201)
            self.assertEqual(self.post(self.payload()).status_code, 429)
        with patch("feedback.services.time.time", return_value=1800000601):
            self.assertEqual(self.post(self.payload()).status_code, 201)

    def test_only_json_posts_are_accepted(self):
        self.assertEqual(self.client.get(reverse("feedback-submit")).status_code, 405)
        self.assertEqual(self.client.post(reverse("feedback-submit"), data={"message": "test"}).status_code, 415)
        self.assertEqual(self.client.post(reverse("feedback-submit"), data="{", content_type="application/json").status_code, 400)
        self.assertEqual(self.post(self.payload(message="x" * 17000)).status_code, 413)
        self.assertFalse(Submission.objects.exists())

    @override_settings(CORS_ALLOWED_ORIGINS=["http://localhost:8081"])
    def test_anonymous_json_api_allows_configured_web_origin_and_native_clients(self):
        self.client = Client(enforce_csrf_checks=True)
        self.assertEqual(self.post(self.payload(), HTTP_ORIGIN="http://localhost:8081").status_code, 201)
        self.assertEqual(self.post(self.payload()).status_code, 201)
        self.assertEqual(self.post(self.payload(), HTTP_ORIGIN="https://evil.example").status_code, 403)

    def test_database_failure_has_safe_retryable_error(self):
        with patch("feedback.views.save_submission", side_effect=OperationalError("private database details")):
            with self.assertLogs("feedback.views", level="ERROR"):
                response = self.post(self.payload())
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("private", response.content.decode())

    def test_sql_and_html_input_remains_plain_data_and_admin_escapes_it(self):
        text = "<script>alert('x')</script> '; DROP TABLE feedback_submission; --"
        self.assertEqual(self.post(self.payload(message=text)).status_code, 201)
        submission = Submission.objects.get()
        self.assertEqual(submission.message, text)
        user = get_user_model().objects.create_superuser(username="staff", password="test-password")
        self.client.force_login(user)
        response = self.client.get(reverse("admin:feedback_submission_change", args=[submission.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "&lt;script&gt;")
        self.assertNotContains(response, "<script>alert('x')</script>")

    def test_admin_requires_staff_and_does_not_allow_add(self):
        self.assertEqual(self.client.get(reverse("admin:feedback_submission_changelist")).status_code, 302)
        user = get_user_model().objects.create_user(username="regular", password="test-password")
        self.client.force_login(user)
        self.assertEqual(self.client.get(reverse("admin:feedback_submission_changelist")).status_code, 302)
        user.is_staff = user.is_superuser = True
        user.save()
        self.assertEqual(self.client.get(reverse("admin:feedback_submission_changelist")).status_code, 200)
        self.assertEqual(self.client.get(reverse("admin:feedback_submission_add")).status_code, 403)
