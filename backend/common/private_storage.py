"""Storage for CMS uploads that keeps applicant files (CVs, photos) off public storage.

Public files use the default storage (R2 in production). Applicant files are written to
PRIVATE_MEDIA_ROOT on the server's media volume, and are only reachable through a
short-lived signed link handed out to staff.
"""

from pathlib import Path

from django.conf import settings
from django.core import signing
from django.core.files.storage import FileSystemStorage, Storage, default_storage
from django.urls import reverse
from django.utils.deconstruct import deconstructible

PRIVATE_PREFIXES = ('cms/speaker-applications/', 'cms/volunteer-applications/')
SIGNING_SALT = 'private-media'
LINK_MAX_AGE_SECONDS = 15 * 60


def is_private_name(name):
    return str(name).startswith(PRIVATE_PREFIXES)


def private_disk():
    return FileSystemStorage(location=Path(settings.MEDIA_ROOT) / 'private')


@deconstructible
class MediaStorage(Storage):
    def _holder(self, name):
        """Where the file lives now. Applicant files saved before this change are still in the default storage."""
        if is_private_name(name):
            disk = private_disk()
            if disk.exists(name):
                return disk
        return default_storage

    def _open(self, name, mode='rb'):
        return self._holder(name).open(name, mode)

    def _save(self, name, content):
        target = private_disk() if is_private_name(name) else default_storage
        return target.save(name, content)

    def exists(self, name):
        return self._holder(name).exists(name)

    def size(self, name):
        return self._holder(name).size(name)

    def delete(self, name):
        self._holder(name).delete(name)

    def url(self, name):
        if not is_private_name(name):
            return default_storage.url(name)
        token = signing.dumps(str(name), salt=SIGNING_SALT)
        return reverse('cms-signed-media', args=[token])


def get_media_storage():
    return MediaStorage()
