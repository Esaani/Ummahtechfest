from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from apps.events.models import Event
from apps.outreach.models import TicketWaitlist, TicketWaitlistStatus

User = get_user_model()
URL = '/api/v1/registrations/admin/dashboard/stats/'


class DashboardFreeRegistrationsTest(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_superuser(email='root@example.com', password='x'))

    def test_free_registrations_are_counted(self):
        before = self.client.get(URL).data['data']['registrations']
        TicketWaitlist.objects.create(event=Event.objects.first(), full_name='Ama Boateng', email='ama@example.com')
        TicketWaitlist.objects.create(
            event=Event.objects.first(),
            full_name='Kojo Mensah', email='kojo@example.com', status=TicketWaitlistStatus.CONTACTED,
        )
        after = self.client.get(URL).data['data']['registrations']  # cache is invalidated on save
        self.assertEqual(after['total'], before['total'] + 2)
        self.assertEqual(after['free_seat'], 2)
        self.assertEqual(after['pending'], before['pending'] + 1)  # only the 'new' one awaits contact
        self.assertEqual(sum(d['count'] for d in after['trend']), sum(d['count'] for d in before['trend']) + 2)


class DashboardPerEventTest(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_superuser(email='root2@example.com', password='x'))
        self.first = Event.objects.order_by('created_at', 'id').first()
        self.second = Event.objects.create(name='Second Summit', slug='second-summit', capacity=10)
        for i in range(3):
            TicketWaitlist.objects.create(event=self.first, full_name=f'F{i}', email=f'f{i}@example.com')
        TicketWaitlist.objects.create(
            event=self.first, full_name='FC', email='fc@example.com', status=TicketWaitlistStatus.CONFIRMED,
        )
        TicketWaitlist.objects.create(event=self.second, full_name='S0', email='s0@example.com')
        TicketWaitlist.objects.create(
            event=self.second, full_name='SC', email='sc@example.com', status=TicketWaitlistStatus.CONFIRMED,
        )

    def stats(self, **params):
        return self.client.get(URL, params).json()['data']

    def test_without_an_event_the_registration_figures_cover_every_event(self):
        data = self.stats()
        self.assertEqual(data['registrations']['free_seat'], 6)
        self.assertEqual(data['registrations']['confirmed'], 2)
        self.assertIsNone(data['event'])

    def test_one_event_shows_only_its_own_people_and_its_places(self):
        second = self.stats(event='second-summit')
        self.assertEqual(second['registrations']['free_seat'], 2)
        self.assertEqual(second['registrations']['confirmed'], 1)
        self.assertEqual(second['event'], {'slug': 'second-summit', 'name': 'Second Summit', 'capacity': 10})
        first = self.stats(event=self.first.slug)
        self.assertEqual(first['registrations']['free_seat'], 4)

    def test_each_event_has_its_own_cached_copy_and_a_change_refreshes_all_of_them(self):
        self.stats(event='second-summit')
        self.stats()
        TicketWaitlist.objects.create(event=self.second, full_name='S9', email='s9@example.com')
        self.assertEqual(self.stats(event='second-summit')['registrations']['free_seat'], 3)
        self.assertEqual(self.stats()['registrations']['free_seat'], 7)
        self.second.capacity = 20
        self.second.save()  # editing an event also refreshes the figures
        self.assertEqual(self.stats(event='second-summit')['event']['capacity'], 20)

    def test_an_unknown_event_is_refused(self):
        self.assertEqual(self.client.get(URL, {'event': 'nope'}).status_code, 400)

    def test_passes_are_counted_under_the_first_event_only(self):
        from apps.registrations.models import PassRegistration, PassType
        member = User.objects.create_user(email='holder@example.com', password='SecurePass123!')
        pass_type = PassType.objects.create(slug='general-pass', name='General', flow='open')
        PassRegistration.objects.create(user=member, pass_type=pass_type, status='paid')
        self.assertEqual(self.stats(event=self.first.slug)['registrations']['paid'], 1)
        self.assertEqual(self.stats(event='second-summit')['registrations']['paid'], 0)
        self.assertEqual(self.stats(event=self.first.slug)['registrations']['confirmed'], 2)  # waitlist 1 + paid pass 1

    def test_waitlist_is_broken_down_by_where_people_have_got_to(self):
        from django.utils import timezone
        TicketWaitlist.objects.filter(email='f0@example.com').update(invited_at=timezone.now())
        TicketWaitlist.objects.filter(email='f1@example.com').update(status=TicketWaitlistStatus.DECLINED)
        cache.clear()
        figures = self.stats(event=self.first.slug)['registrations']
        self.assertEqual(
            (figures['not_asked'], figures['asked'], figures['confirmed'], figures['declined']), (1, 1, 1, 1),
        )
