from django.db import migrations

FIRST_EVENT_SLUG = 'ummah-tech-fest-ghana-2027'


def assign(apps, schema_editor):
    Event = apps.get_model('events', 'Event')
    TicketWaitlist = apps.get_model('outreach', 'TicketWaitlist')
    first = Event.objects.get(slug=FIRST_EVENT_SLUG, deleted_at__isnull=True)
    TicketWaitlist.objects.filter(event__isnull=True).update(event=first)


class Migration(migrations.Migration):
    """Step 2 of 3: every existing sign-up belongs to the first event."""

    dependencies = [('outreach', '0010_ticketwaitlist_event_confirmed')]
    operations = [migrations.RunPython(assign, migrations.RunPython.noop)]
