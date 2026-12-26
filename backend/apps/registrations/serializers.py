from rest_framework import serializers

from apps.registrations.models import PassType
from common.slug_utils import unique_slug_for_model



class PassTypeAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = PassType
        fields = [
            'id', 'slug', 'name', 'description', 'flow', 'is_active', 'is_open_for_registration',
            'sort_order', 'icon', 'tag', 'features', 'cta_label', 'display_color',
            'is_outline_style', 'show_on_signup', 'is_wired', 'price_ghs',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at']

    def create(self, validated_data):
        validated_data['slug'] = unique_slug_for_model(PassType, validated_data['name'])
        return super().create(validated_data)

    def validate_features(self, value):
        if value is None:
            return []
        if not isinstance(value, list):
            raise serializers.ValidationError('Features must be a list of strings.')
        return [str(item) for item in value]
