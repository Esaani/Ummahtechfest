from django.urls import path

from apps.events.views import AdminEventDetailView, CurrentEventView, AdminEventListCreateView, PublicEventView

urlpatterns = [
    path('admin/events/', AdminEventListCreateView.as_view(), name='admin-events'),
    path('admin/events/<uuid:event_id>/', AdminEventDetailView.as_view(), name='admin-event-detail'),
    path('current/', CurrentEventView.as_view(), name='current-event'),
    path('<slug:slug>/', PublicEventView.as_view(), name='public-event'),
]
