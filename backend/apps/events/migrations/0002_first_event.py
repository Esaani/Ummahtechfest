from django.db import migrations

SLUG = 'ummah-tech-fest-ghana-2027'
NAME = 'Ummah Tech Fest Ghana 2027'


def create_first_event(apps, schema_editor):
    Event = apps.get_model('events', 'Event')
    if not Event.objects.filter(slug=SLUG, deleted_at__isnull=True).exists():
        Event.objects.create(name=NAME, slug=SLUG)


class Migration(migrations.Migration):
    dependencies = [('events', '0001_initial')]
    # Left in place on reverse: waitlist rows may point at it, and the next step owns that link.
    operations = [migrations.RunPython(create_first_event, migrations.RunPython.noop)]
