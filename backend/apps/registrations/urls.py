from django.urls import path

from apps.registrations.views import (
    AdminDashboardStatsView,
    AdminPassTypeDetailView,
    AdminPassTypeListCreateView,
)

urlpatterns = [
    path('admin/pass-types/', AdminPassTypeListCreateView.as_view(), name='admin-pass-types'),
    path('admin/pass-types/<uuid:pass_type_id>/', AdminPassTypeDetailView.as_view(), name='admin-pass-type-detail'),
    path('admin/dashboard/stats/', AdminDashboardStatsView.as_view(), name='admin-dashboard-stats'),
]
