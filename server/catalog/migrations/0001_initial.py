# Generated for the first database-backed city catalog.
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Category",
            fields=[
                ("id", models.SlugField(max_length=64, primary_key=True, serialize=False, verbose_name="ідентифікатор")),
                ("name_uk", models.CharField(max_length=80, verbose_name="назва українською")),
                ("name_en", models.CharField(max_length=80, verbose_name="назва англійською")),
                ("icon", models.CharField(max_length=80, verbose_name="іконка")),
                ("sort_order", models.PositiveSmallIntegerField(default=0, verbose_name="порядок")),
            ],
            options={
                "verbose_name": "категорія",
                "verbose_name_plural": "категорії",
                "ordering": ("sort_order", "id"),
            },
        ),
        migrations.CreateModel(
            name="City",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=120, unique=True, verbose_name="назва")),
                ("slug", models.SlugField(max_length=140, unique=True, verbose_name="адреса")),
                ("coordinates", models.JSONField(blank=True, null=True, verbose_name="координати")),
                ("weather", models.JSONField(blank=True, default=dict, verbose_name="дані погоди")),
                ("sort_order", models.PositiveSmallIntegerField(default=0, verbose_name="порядок")),
            ],
            options={
                "verbose_name": "місто",
                "verbose_name_plural": "міста",
                "ordering": ("sort_order", "name"),
            },
        ),
        migrations.CreateModel(
            name="HistoryEntry",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("language", models.CharField(default="uk", max_length=8, verbose_name="мова")),
                ("sort_order", models.PositiveSmallIntegerField(default=0, verbose_name="порядок")),
                ("title", models.CharField(max_length=240, verbose_name="заголовок")),
                ("text", models.TextField(blank=True, verbose_name="текст")),
                ("image", models.URLField(blank=True, max_length=1000, verbose_name="зображення")),
                ("image_credit", models.CharField(blank=True, max_length=500, verbose_name="автор фото")),
                ("image_source", models.URLField(blank=True, max_length=1000, verbose_name="джерело фото")),
                ("extra", models.JSONField(blank=True, default=dict, verbose_name="додаткові дані")),
                ("city", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="history", to="catalog.city")),
            ],
            options={
                "verbose_name": "історичний факт",
                "verbose_name_plural": "історія міст",
                "ordering": ("sort_order", "id"),
            },
        ),
        migrations.CreateModel(
            name="Hotel",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("legacy_id", models.PositiveIntegerField(verbose_name="ID у застосунку")),
                ("name", models.CharField(max_length=240, verbose_name="назва")),
                ("description", models.TextField(blank=True, verbose_name="опис")),
                ("rating", models.DecimalField(blank=True, decimal_places=1, max_digits=3, null=True, verbose_name="рейтинг")),
                ("review_count", models.PositiveIntegerField(default=0, verbose_name="кількість відгуків")),
                ("address", models.CharField(blank=True, max_length=500, verbose_name="адреса")),
                ("coordinates", models.JSONField(blank=True, null=True, verbose_name="координати")),
                ("contacts", models.JSONField(blank=True, null=True, verbose_name="контакти")),
                ("working_hours", models.JSONField(blank=True, null=True, verbose_name="години роботи")),
                ("photos", models.JSONField(blank=True, default=list, verbose_name="фото")),
                ("extra", models.JSONField(blank=True, default=dict, verbose_name="додаткові дані")),
                ("city", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="catalog.city")),
            ],
            options={"verbose_name": "готель", "verbose_name_plural": "готелі", "ordering": ("legacy_id",)},
        ),
        migrations.CreateModel(
            name="Place",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("legacy_id", models.PositiveIntegerField(verbose_name="ID у застосунку")),
                ("name", models.CharField(max_length=240, verbose_name="назва")),
                ("description", models.TextField(blank=True, verbose_name="опис")),
                ("rating", models.DecimalField(blank=True, decimal_places=1, max_digits=3, null=True, verbose_name="рейтинг")),
                ("review_count", models.PositiveIntegerField(default=0, verbose_name="кількість відгуків")),
                ("address", models.CharField(blank=True, max_length=500, verbose_name="адреса")),
                ("coordinates", models.JSONField(blank=True, null=True, verbose_name="координати")),
                ("contacts", models.JSONField(blank=True, null=True, verbose_name="контакти")),
                ("working_hours", models.JSONField(blank=True, null=True, verbose_name="години роботи")),
                ("photos", models.JSONField(blank=True, default=list, verbose_name="фото")),
                ("extra", models.JSONField(blank=True, default=dict, verbose_name="додаткові дані")),
                ("category", models.CharField(blank=True, db_index=True, max_length=64, verbose_name="категорія")),
                ("city", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to="catalog.city")),
            ],
            options={"verbose_name": "місце", "verbose_name_plural": "місця", "ordering": ("legacy_id",)},
        ),
        migrations.AddConstraint(
            model_name="historyentry",
            constraint=models.UniqueConstraint(fields=("city", "language", "sort_order"), name="unique_history_order_per_city_language"),
        ),
        migrations.AddConstraint(
            model_name="hotel",
            constraint=models.UniqueConstraint(fields=("city", "legacy_id"), name="unique_hotel_id_per_city"),
        ),
        migrations.AddConstraint(
            model_name="place",
            constraint=models.UniqueConstraint(fields=("city", "legacy_id"), name="unique_place_id_per_city"),
        ),
    ]
