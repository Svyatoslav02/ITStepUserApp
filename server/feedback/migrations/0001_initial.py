import django.core.validators
import uuid
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
    ]

    operations = [
        migrations.CreateModel(
            name='Submission',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('topic', models.CharField(choices=[('bug', 'Помилка'), ('place', 'Порадити місце'), ('review', 'Відгук про застосунок'), ('other', 'Інше')], max_length=16, verbose_name='тема')),
                ('reply_contact', models.CharField(blank=True, max_length=254, verbose_name='контакт для відповіді')),
                ('message', models.TextField(max_length=1000, verbose_name='повідомлення')),
                ('screen', models.CharField(blank=True, max_length=200, verbose_name='екран із помилкою')),
                ('place_name', models.CharField(blank=True, max_length=200, verbose_name='назва місця')),
                ('city', models.CharField(blank=True, max_length=200, verbose_name='місто')),
                ('address', models.CharField(blank=True, max_length=200, verbose_name='адреса або орієнтир')),
                ('rating', models.PositiveSmallIntegerField(blank=True, null=True, validators=[django.core.validators.MinValueValidator(1), django.core.validators.MaxValueValidator(5)], verbose_name='оцінка')),
                ('status', models.CharField(choices=[('new', 'Нове'), ('in_progress', 'В роботі'), ('resolved', 'Опрацьоване'), ('spam', 'Спам')], db_index=True, default='new', max_length=16, verbose_name='статус')),
                ('staff_notes', models.TextField(blank=True, verbose_name='нотатки команди')),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True, verbose_name='надіслано')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='оновлено')),
            ],
            options={
                'verbose_name': 'звернення',
                'verbose_name_plural': 'звернення',
                'ordering': ('-created_at',),
                'constraints': [models.CheckConstraint(condition=models.Q(('rating__isnull', True), models.Q(('rating__gte', 1), ('rating__lte', 5)), _connector='OR'), name='feedback_rating_range')],
            },
        ),
        migrations.CreateModel(
            name='SubmissionRateLimit',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('client_hash', models.CharField(max_length=64)),
                ('window', models.PositiveBigIntegerField()),
                ('count', models.PositiveIntegerField(default=0)),
            ],
            options={
                'indexes': [models.Index(fields=['window'], name='feedback_window_idx')],
                'constraints': [models.UniqueConstraint(fields=('client_hash', 'window'), name='feedback_client_window')],
            },
        ),
    ]
