export const PAGES = {
  home: {
    path: '/',
    title: 'Home',
    live: true,
  },
  sponsor: {
    path: '/sponsor',
    title: 'Sponsor',
    live: true,
  },
  volunteer: {
    path: '/volunteer',
    title: 'Volunteer',
    live: true,
  },
  register: {
    path: '/register',
    title: 'Register',
    live: true,
  },
  schedule: {
    path: '/schedule',
    title: 'Schedule',
    live: true,
    icon: 'calendar_month',
    headline: 'Event schedule',
    message:
      'The full three-day agenda, sessions, and workshops are being finalized. We will publish the timetable shortly.',
    relatedLinks: [
      { to: '/volunteer', label: 'Volunteer program' },
      { to: '/tickets', label: 'Register free' },
    ],
  },
  tickets: {
    path: '/tickets',
    title: 'Tickets',
    live: true,
    icon: 'confirmation_number',
    headline: 'Tickets',
    message: 'Entry is free. Reserve your seat and we will email your joining details.',
    relatedLinks: [
      { to: '/volunteer', label: 'Volunteer program' },
      { to: '/sponsor', label: 'Become a sponsor' },
    ],
  },
  archive: {
    path: '/archive',
    title: 'Past events',
    live: false,
    icon: 'photo_library',
    headline: 'Past events',
    message: 'Photos and highlights from earlier editions will appear here.',
  },
  codeOfConduct: {
    path: '/code-of-conduct',
    title: 'Code of Conduct',
    live: false,
    icon: 'handshake',
    headline: 'Code of Conduct',
    message: 'Our Code of Conduct is being finalised.',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy',
    live: false,
    icon: 'lock',
    headline: 'Privacy Policy',
    message: 'Our Privacy Policy is being finalised.',
  },
  terms: {
    path: '/terms',
    title: 'Terms',
    live: false,
    icon: 'description',
    headline: 'Terms',
    message: 'Our Terms are being finalised.',
  },
}

/** Lookup by route path */
export const PAGES_BY_PATH = Object.fromEntries(
  Object.values(PAGES).map((p) => [p.path, p]),
)

export function isPageLive(path) {
  const page = PAGES_BY_PATH[path]
  if (!page) return true
  return page.live !== false
}

export function getPageByPath(path) {
  return PAGES_BY_PATH[path]
}
