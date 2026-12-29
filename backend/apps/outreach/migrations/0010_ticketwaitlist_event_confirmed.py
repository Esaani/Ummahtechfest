import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    """Step 1 of 3: add the event link (empty for now), the confirmed fields and the new status."""

    dependencies = [
        ('events', '0002_first_event'),
        ('outreach', '0009_sponsor_interest_and_phone'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name='ticketwaitlist',
            name='event',
            field=models.ForeignKey(
                null=True, on_delete=django.db.models.deletion.PROTECT, related_name='waitlist_entries',
                db_column='event_id', to='events.event',
            ),
        ),
        migrations.AddField(
            model_name='ticketwaitlist',
            name='confirmed_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='ticketwaitlist',
            name='confirmed_by',
            field=models.ForeignKey(
                blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+',
                db_column='confirmed_by_id', to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AlterField(
            model_name='ticketwaitlist',
            name='status',
            field=models.CharField(
                choices=[('new', 'New'), ('contacted', 'Contacted'), ('converted', 'Converted'),
                         ('confirmed', 'Confirmed'), ('closed', 'Closed')],
                db_index=True, default='new', max_length=32,
            ),
        ),
    ]
