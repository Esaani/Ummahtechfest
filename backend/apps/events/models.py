from django.db import models

from common.models import BaseModel

# The event that existed before the platform could host more than one. Waitlist entries made
# before events were introduced belong to it; so does a sign-up that names no event.
FIRST_EVENT_SLUG = 'ummah-tech-fest-ghana-2027'
FIRST_EVENT_NAME = 'Ummah Tech Fest Ghana 2027'


class Event(BaseModel):
    """One event the platform hosts. Dates and venue are optional: nothing is invented for them."""

    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=80)
    starts_on = models.DateField(null=True, blank=True)
    ends_on = models.DateField(null=True, blank=True)
    venue = models.CharField(max_length=255, blank=True)
    time_label = models.CharField(max_length=80, blank=True, help_text='As shown to the public, e.g. 1:30 - 4:00 PM GMT')
    format_label = models.CharField(max_length=80, blank=True, help_text='As shown to the public, e.g. In person + online')
    description = models.TextField(blank=True, max_length=1000, help_text='Shown to the public')
    image_url = models.URLField(blank=True, max_length=500)
    capacity = models.PositiveIntegerField(null=True, blank=True)
    is_open_for_signup = models.BooleanField(default=True)

    class Meta:
        db_table = 'events'
        ordering = ['created_at', 'id']
        constraints = [
            models.UniqueConstraint(
                fields=['slug'],
                condition=models.Q(deleted_at__isnull=True),
                name='unique_event_slug_alive',
            ),
            models.CheckConstraint(
                condition=models.Q(ends_on__isnull=True) | models.Q(starts_on__isnull=True)
                | models.Q(ends_on__gte=models.F('starts_on')),
                name='event_ends_after_start',
            ),
        ]

    def __str__(self):
        return self.name
