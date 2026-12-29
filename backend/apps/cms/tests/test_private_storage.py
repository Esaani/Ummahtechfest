import tempfile

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management import call_command
from django.test import TestCase, override_settings

from apps.cms.models import MediaAsset
from apps.cms.services import publish_speaker_photo
from common.private_storage import private_disk


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class PrivateStorageTest(TestCase):
    def _asset(self, folder, private):
        asset = MediaAsset(folder=folder, is_private=private, mime_type='image/png')
        asset.file.save('a.png', ContentFile(b'\x89PNG\r\n\x1a\nx'), save=False)
        asset.save()
        return asset

    def test_applicant_file_stays_out_of_default_storage_and_needs_a_signed_link(self):
        asset = self._asset('volunteer-applications/photos', True)
        self.assertFalse(default_storage.exists(asset.file.name))
        self.assertTrue(private_disk().exists(asset.file.name))
        url = asset.file.url
        self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(self.client.get(url[:-4] + 'zzz/').status_code, 404)
        self.assertEqual(self.client.get(f'/media/{asset.file.name}').status_code, 404)

    def test_published_speaker_photo_is_a_public_copy(self):
        source = self._asset('speaker-applications/photos', True)
        public = publish_speaker_photo(source)
        self.assertFalse(public.is_private)
        self.assertTrue(default_storage.exists(public.file.name))
        self.assertEqual(publish_speaker_photo(source).pk, public.pk)

    def test_command_moves_old_files_only_with_apply(self):
        name = default_storage.save('cms/volunteer-applications/cvs/old.pdf', ContentFile(b'%PDF-1'))
        MediaAsset.objects.create(file=name, is_private=True)
        call_command('secure_applicant_files', stdout=open('/dev/null', 'w'))
        self.assertTrue(default_storage.exists(name))
        call_command('secure_applicant_files', '--apply', stdout=open('/dev/null', 'w'))
        self.assertFalse(default_storage.exists(name))
        self.assertTrue(private_disk().exists(name))
