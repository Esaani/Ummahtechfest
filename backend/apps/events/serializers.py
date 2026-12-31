from django.utils.text import slugify
from rest_framework import serializers

from apps.events.models import Event

# The only formats staff can pick; the admin drop-down lists the same three.
EVENT_FORMATS = ('In person', 'Online', 'In person + online')


class EventPublicSerializer(serializers.ModelSerializer):
    """What a sign-up page needs. No capacity and no counts."""

    class Meta:
        model = Event
        fields = ['name', 'slug', 'starts_on', 'ends_on', 'venue', 'time_label', 'format_label', 'description',
                  'image_url', 'is_open_for_signup']
        read_only_fields = fields


class EventAdminSerializer(serializers.ModelSerializer):
    # Counts are added by the view with one query, not one per event.
    confirmed_count = serializers.IntegerField(read_only=True, default=0)
    waitlist_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Event
        fields = [
            'id', 'name', 'slug', 'starts_on', 'ends_on', 'venue', 'time_label', 'format_label', 'description',
            'image_url', 'capacity',
            'is_open_for_signup',
            'confirmed_count', 'waitlist_count', 'created_at',
        ]
        read_only_fields = ['id', 'confirmed_count', 'waitlist_count', 'created_at']
        extra_kwargs = {'slug': {'required': False}}

    def validate_name(self, value):
        value = ' '.join((value or '').split())
        if len(value) < 3:
            raise serializers.ValidationError('Enter the event name.')
        return value

    def validate_slug(self, value):
        value = slugify(value or '')
        if not value:
            raise serializers.ValidationError('Use letters, numbers and hyphens.')
        return value

    def validate_format_label(self, value):
        # An event saved before the list existed keeps its wording until someone picks another.
        if value and value not in EVENT_FORMATS and value != getattr(self.instance, 'format_label', None):
            raise serializers.ValidationError('Choose In person, Online or In person + online.')
        return value

    def validate_capacity(self, value):
        if value is not None and value < 1:
            raise serializers.ValidationError('Capacity must be at least 1, or empty for no limit.')
        return value

    def validate(self, attrs):
        if self.instance is None and not attrs.get('slug'):
            attrs['slug'] = slugify(attrs.get('name', ''))[:80]
        slug = attrs.get('slug')
        if slug:
            taken = Event.objects.filter(slug=slug)
            if self.instance:
                taken = taken.exclude(pk=self.instance.pk)
            if taken.exists():
                raise serializers.ValidationError({'slug': ['Another event already uses this web address.']})
        starts = attrs.get('starts_on', getattr(self.instance, 'starts_on', None))
        ends = attrs.get('ends_on', getattr(self.instance, 'ends_on', None))
        if starts and ends and ends < starts:
            raise serializers.ValidationError({'ends_on': ['The end date cannot be before the start date.']})
        return attrs
