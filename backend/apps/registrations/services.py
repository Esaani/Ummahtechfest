import logging
from django.core.cache import cache

logger = logging.getLogger('ummah_tech_fest')

DASHBOARD_VERSION_KEY = 'admin:dashboard:version'
DASHBOARD_TTL = 3600  # 1 hour


class DashboardCacheService:
    """Dashboard numbers are cached per event ("all" when none is chosen). A saved change bumps one
    version number, which retires every event's copy at once."""

    @staticmethod
    def _key(event_slug):
        version = cache.get(DASHBOARD_VERSION_KEY) or 1
        return f'admin:dashboard:stats:v3:{version}:{event_slug or "all"}'

    @classmethod
    def get_stats(cls, event_slug=None):
        return cache.get(cls._key(event_slug))

    @classmethod
    def set_stats(cls, data, event_slug=None):
        cache.set(cls._key(event_slug), data, DASHBOARD_TTL)
        logger.info('dashboard_stats_cached_updated')

    @staticmethod
    def invalidate():
        if not cache.add(DASHBOARD_VERSION_KEY, 2, None):
            try:
                cache.incr(DASHBOARD_VERSION_KEY)
            except ValueError:  # expired between the two calls
                cache.set(DASHBOARD_VERSION_KEY, 2, None)
        logger.info('dashboard_stats_cache_invalidated')
