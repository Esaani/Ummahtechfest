"""Helpers for sponsorship packages shown on /sponsor and outreach forms."""

from apps.cms.models import SiteSection, SponsorshipBenefitRow, SponsorshipPackage
from apps.cms.section_media import publish_section_content
from apps.outreach.models import SponsorInterest, SponsorTierInterest


def published_packages(*, inquiry_form=False, comparison_table=False):
    qs = SponsorshipPackage.objects.filter(is_published=True)
    if inquiry_form:
        qs = qs.filter(show_on_inquiry_form=True)
    if comparison_table:
        qs = qs.filter(show_in_comparison_table=True)
    return qs.order_by('sort_order', 'name')


def inquiry_tier_slugs():
    """Values the public enquiry form accepts (what the partner is interested in; no tiers)."""
    return list(SponsorInterest.values)


def inquiry_tier_options():
    return [{'value': v, 'label': label, 'description': ''} for v, label in SponsorInterest.choices]


def tier_label_for_slug(slug):
    try:
        return SponsorInterest(slug).label
    except ValueError:
        pass
    pkg = SponsorshipPackage.objects.filter(slug=slug).first()
    if pkg:
        return pkg.name
    try:
        return SponsorTierInterest(slug).label
    except ValueError:
        return slug


def sponsor_page_hero(request=None):
    section = SiteSection.objects.filter(slug='sponsor-hero', is_published=True).first()
    defaults = {
        'hero_image_url': '',
        'stat_value': '5,000+',
        'stat_label': 'Targeted Tech Professionals',
    }
    if not section:
        return defaults
    content = publish_section_content(section.content, request)
    return {
        'hero_image_url': content.get('hero_image_url') or '',
        'stat_value': content.get('stat_value') or defaults['stat_value'],
        'stat_label': content.get('stat_label') or defaults['stat_label'],
    }


def build_public_sponsorship_payload(request=None):
    all_packages = list(published_packages())
    columns = [p for p in all_packages if p.show_in_comparison_table]
    benefit_rows = list(SponsorshipBenefitRow.objects.all().order_by('sort_order', 'label'))
    table_rows = []
    for row in benefit_rows:
        values = {}
        for col in columns:
            values[col.slug] = (col.benefit_values or {}).get(row.key, '—')
        table_rows.append({'key': row.key, 'label': row.label, 'values': values})

    inquiry_tiers = inquiry_tier_options()

    return {
        'packages': [
            {
                'slug': p.slug,
                'name': p.name,
                'tagline': p.tagline,
                'price_display': p.price_display,
                'highlight_column': p.highlight_column,
                'show_on_inquiry_form': p.show_on_inquiry_form,
                'show_in_comparison_table': p.show_in_comparison_table,
            }
            for p in all_packages
        ],
        'comparison_columns': [
            {
                'slug': p.slug,
                'name': p.name,
                'price_display': p.price_display,
                'highlight_column': p.highlight_column,
            }
            for p in columns
        ],
        'comparison_rows': table_rows,
        'inquiry_tiers': inquiry_tiers,
        'hero': sponsor_page_hero(request),
    }
