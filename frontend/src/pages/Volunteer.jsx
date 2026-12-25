import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { volunteerApi } from '../api/client'
import { useAuth } from '../context/AuthContext'

const PATHWAYS = [
  { title: 'Event & Community Support', items: ['Workshop Assistants', 'Guest Relations & Registration', 'Event Logistics', 'Community Outreach'] },
  { title: 'Creative & Multimedia', items: ['Graphic Design', 'Motion Design', 'Videography', 'Photography', 'Video Editing', 'Social Media Content'] },
  {
    title: 'Technical & Training',
    items: [
      'Coding Trainer',
      'AI & Emerging Tech Facilitator',
      'Tech Mentor',
      'STEM Education Volunteer',
      'Technical Support Volunteer',
    ],
  },
]

export default function Volunteer() {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const [hasApplication, setHasApplication] = useState(false)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      setHasApplication(false)
      return
    }
    setChecking(true)
    volunteerApi
      .eligibility()
      .then((res) => setHasApplication(res.data?.has_application ?? false))
      .catch(() => setHasApplication(false))
      .finally(() => setChecking(false))
  }, [authLoading, isAuthenticated])

  const ctaHref = hasApplication ? '/volunteer/status' : '/volunteer/apply'
  const ctaLabel = hasApplication ? 'View application status' : 'Apply now'

  return (
    <main>
      <header className="bg-forest-deep text-white pt-32 md:pt-40 pb-16 md:pb-20 text-center px-margin-mobile md:px-margin-desktop" data-aos="fade-up">
        <p className="font-technical font-bold text-primary-fixed uppercase tracking-[0.18em] text-[11px] md:text-xs mb-4">Serve the Ummah</p>
        <h1 className="headline-lg text-white mb-6">Volunteer <span className="text-primary-fixed">Program</span></h1>
        <p className="body-lg text-white/80 max-w-3xl mx-auto">
          Help deliver workshops, guest experiences, and the digital presence of Ummah Tech Fest Ghana 2027.
        </p>
      </header>

      <div className="bg-surface-container-high py-16 md:py-20">
      <section className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        {PATHWAYS.map((p) => (
          <div key={p.title} className="card-cut bg-white p-8" data-aos="fade-up">
            <h2 className="headline-sm text-primary-ink mb-4">{p.title}</h2>
            <ul className="space-y-2 body-md text-on-surface-variant">
              {p.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-primary-ink">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      </div>

      <div className="bg-primary-fixed py-16 md:py-20 px-margin-mobile md:px-margin-desktop">
      <section className="card-cut bg-white p-10 text-center max-w-3xl mx-auto" data-aos="zoom-in">
        <h2 className="headline-sm text-primary mb-4">Ready to join?</h2>
        <p className="body-md text-on-surface-variant mb-8 max-w-xl mx-auto">
          {hasApplication
            ? 'You have already submitted your volunteer application. Track its status below.'
            : 'Each person may apply once. Submit your skills, availability, and preferred pathways — our team will review and follow up.'}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to={authLoading || checking ? '/volunteer' : ctaHref}
            className="btn-primary btn-cutout-corner inline-flex px-10 py-4 label-md font-black uppercase tracking-widest"
          >
            {authLoading || checking ? 'Loading...' : ctaLabel}
          </Link>
        </div>
        {!isAuthenticated && !authLoading && (
          <p className="body-md text-on-surface-variant mt-6 text-sm">
            You will sign in or create an account on the next step — no ticket purchase required to volunteer.
          </p>
        )}
      </section>
      </div>
    </main>
  )
}
