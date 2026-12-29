"""Move applicant files that are still in the default (public) storage to private storage."""

from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand

from apps.cms.models import FeaturedSpeaker, MediaAsset
from apps.cms.services import publish_speaker_photo
from common.private_storage import PRIVATE_PREFIXES, private_disk


class Command(BaseCommand):
    help = 'Move applicant CVs and photos out of public storage. Dry run unless --apply is given.'

    def add_arguments(self, parser):
        parser.add_argument('--apply', action='store_true', help='Copy the files and delete the public copies.')

    def handle(self, *args, apply=False, **options):
        disk = private_disk()

        # Published speaker cards must not depend on a private file
        for speaker in FeaturedSpeaker.all_objects.select_related('image_asset').filter(image_asset__is_private=True):
            self.stdout.write(f'Speaker card needs a public photo copy: {speaker.pk}')
            if apply:
                speaker.image_asset = publish_speaker_photo(speaker.image_asset)
                speaker.save(update_fields=['image_asset', 'updated_at'])

        moved = failed = 0
        for asset in MediaAsset.all_objects.exclude(file=''):
            name = asset.file.name
            if not name.startswith(PRIVATE_PREFIXES) or not default_storage.exists(name):
                continue
            if not apply:
                self.stdout.write(f'Would move: {name}')
                moved += 1
                continue
            if not disk.exists(name):
                with default_storage.open(name, 'rb') as source:
                    disk.save(name, source)
            if disk.size(name) != default_storage.size(name):
                self.stderr.write(f'Size mismatch, public copy kept: {name}')
                failed += 1
                continue
            default_storage.delete(name)
            moved += 1

        verb = 'Moved' if apply else 'Would move'
        self.stdout.write(f'{verb} {moved} file(s); {failed} failed.')
