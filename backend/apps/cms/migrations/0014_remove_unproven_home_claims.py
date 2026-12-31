"""Replace unproven claims in the stored homepage text.

Seeders never overwrite existing rows and the admin has no field for either text. Each value is changed
only while it still holds the old wording, so an edit made since is left alone.
"""

from django.db import migrations

CHANGES = [
    (
        'home-hero',
        'subtitle_mobile',
        "Join 5,000+ innovators for Africa's largest gathering of Muslim tech talent.",
        'An afternoon of expert talks, a panel discussion and a hands-on AI workshop in Accra and online.',
    ),
    (
        'home-final-cta',
        'body',
        'Secure your spot at the most anticipated tech event in Africa.',
        'Entry is free and seats are limited. Friday 15 January 2027, Accra AI Community Centre.',
    ),
]


def replace_claims(apps, schema_editor):
    SiteSection = apps.get_model('cms', 'SiteSection')
    for slug, field, old, new in CHANGES:
        for section in SiteSection.objects.filter(slug=slug):
            content = section.content or {}
            if content.get(field) == old:
                section.content = {**content, field: new}
                section.save(update_fields=['content'])


class Migration(migrations.Migration):
    dependencies = [('cms', '0013_alter_mediaasset_file')]
    operations = [migrations.RunPython(replace_claims, migrations.RunPython.noop)]
