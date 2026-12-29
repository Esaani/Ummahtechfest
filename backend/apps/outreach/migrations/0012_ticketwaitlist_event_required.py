import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    """Step 3 of 3: the event is required, and an email is unique per event, not across all events."""

    dependencies = [('outreach', '0011_assign_waitlist_to_first_event')]

    operations = [
        migrations.AlterField(
            model_name='ticketwaitlist',
            name='event',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT, related_name='waitlist_entries',
                db_column='event_id', to='events.event',
            ),
        ),
        migrations.RemoveConstraint(model_name='ticketwaitlist', name='unique_ticket_waitlist_email_alive'),
        migrations.AddConstraint(
            model_name='ticketwaitlist',
            constraint=models.UniqueConstraint(
                condition=models.Q(('deleted_at__isnull', True)), fields=('event', 'email'),
                name='unique_ticket_waitlist_event_email_alive',
            ),
        ),
    ]
