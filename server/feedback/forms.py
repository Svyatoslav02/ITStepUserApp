import re

from django import forms
from django.core.exceptions import ValidationError
from django.core.validators import validate_email

from .models import Submission


class SubmissionForm(forms.Form):
    submission_id = forms.UUIDField()
    topic = forms.ChoiceField(choices=Submission.Topic.choices)
    message = forms.CharField(min_length=10, max_length=1000)
    reply_contact = forms.CharField(max_length=254, required=False)
    screen = forms.CharField(max_length=200, required=False)
    place_name = forms.CharField(max_length=200, required=False)
    city = forms.CharField(max_length=200, required=False)
    address = forms.CharField(max_length=200, required=False)
    rating = forms.IntegerField(min_value=1, max_value=5, required=False)

    def clean(self):
        data = super().clean()
        topic = data.get("topic")
        for field, value in data.items():
            if isinstance(value, str) and re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", value):
                self.add_error(field, "Приберіть недопустимі керувальні символи.")
        if topic == Submission.Topic.REVIEW:
            if data.get("rating") is None and "rating" not in self.errors:
                self.add_error("rating", "Оберіть оцінку від 1 до 5 зірок.")
            data["reply_contact"] = ""
        else:
            contact = data.get("reply_contact", "")
            try:
                validate_email(contact)
            except ValidationError:
                digits = re.sub(r"\D", "", contact)
                if not re.fullmatch(r"\+?[\d\s()-]+", contact) or not 7 <= len(digits) <= 15:
                    self.add_error("reply_contact", "Вкажіть коректний email або номер телефону.")
            data["rating"] = None
        if topic == Submission.Topic.PLACE:
            for field in ("place_name", "city"):
                if not data.get(field) and field not in self.errors:
                    self.add_error(field, "Заповніть назву місця та місто.")
        else:
            for field in ("place_name", "city", "address"):
                data[field] = ""
        if topic != Submission.Topic.BUG:
            data["screen"] = ""
        return data


def parse_submission(payload):
    if not isinstance(payload, dict):
        raise ValidationError("Очікується JSON-об’єкт.")
    fields = {"submissionId", "topic", "message", "replyContact", "screen", "place", "rating"}
    if payload.keys() - fields:
        raise ValidationError("Запит містить невідомі поля.")
    place = payload.get("place", {})
    if not isinstance(place, dict) or place.keys() - {"name", "city", "address"}:
        raise ValidationError("Некоректні дані місця.")
    for key in fields - {"place", "rating"}:
        if key in payload and not isinstance(payload[key], str):
            raise ValidationError("Текстові поля мають містити текст.")
    if any(not isinstance(value, str) for value in place.values()):
        raise ValidationError("Поля місця мають містити текст.")
    if "rating" in payload and (type(payload["rating"]) is not int):
        raise ValidationError("Оцінка має бути цілим числом від 1 до 5.")
    return {
        "submission_id": payload.get("submissionId"), "topic": payload.get("topic"),
        "message": payload.get("message"), "reply_contact": payload.get("replyContact", ""),
        "screen": payload.get("screen", ""), "rating": payload.get("rating"),
        "place_name": place.get("name", ""), "city": place.get("city", ""), "address": place.get("address", ""),
    }
