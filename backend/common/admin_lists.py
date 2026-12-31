"""Paging, search and status filtering for the staff lists, so a long list never loads in one go."""
from math import ceil

from django.db.models import Q
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

DEFAULT_PAGE_SIZE = 25
MAX_PAGE_SIZE = 100
MAX_SEARCH_LENGTH = 100


def _whole_number(request, name, default, low, high):
    raw = request.query_params.get(name)
    if raw in (None, ''):
        return default
    try:
        value = int(raw)
    except ValueError:
        raise ValidationError({name: ['Must be a whole number.']}) from None
    if not low <= value <= high:
        raise ValidationError({name: [f'Must be between {low} and {high}.']})
    return value


def status_filter(request, choices, param='status'):
    """The ?status= value (or another named parameter), or None for all.
    An unknown value is refused, not silently empty."""
    value = request.query_params.get(param)
    if not value:
        return None
    if value not in dict(choices):
        raise ValidationError({param: ['Unknown status.']})
    return value


def searched(request, queryset, search_fields):
    """Filters by ?q= across the given fields. Lists and their downloads share this, so both match."""
    term = request.query_params.get('q', '').strip()[:MAX_SEARCH_LENGTH]
    if term and search_fields:
        match = Q()
        for field in search_fields:
            match |= Q(**{f'{field}__icontains': term})
        queryset = queryset.filter(match)
    return queryset


def paginated(request, queryset, serialize, search_fields=()):
    """Filters by ?q= (name, email and so on), then returns one page.

    ?page= is counted from 1 and a page past the end gives the last page; ?page_size= is 1 to 100.
    `queryset` must already be ordered with a unique tie-breaker, or pages can overlap."""
    queryset = searched(request, queryset, search_fields)
    size = _whole_number(request, 'page_size', DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE)
    requested = _whole_number(request, 'page', 1, 1, 1_000_000)
    total = queryset.count()
    pages = max(1, ceil(total / size))
    page = min(requested, pages)
    start = (page - 1) * size
    return Response({
        'data': serialize(queryset[start:start + size]),
        'meta': {'page': page, 'page_size': size, 'total': total, 'total_pages': pages},
    })
