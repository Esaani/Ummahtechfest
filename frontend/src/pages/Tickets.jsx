import { useEffect, useState } from 'react'
import { eventApi } from '../api/client'
import EventAbout from '../components/EventAbout'
import GeneralPassCard from '../components/GeneralPassCard'
import FreeSeatForm from '../components/FreeSeatForm'

const FAQ = [
  {
    q: 'Is the event really free?',
    a: 'Yes. The General Attendee Pass costs nothing. Seats in the room are limited, so register early.',
  },
  {
    q: 'Can I join online?',
    a: 'Yes. Choose "Online" when you register and we will email you the joining link.',
  },
  {
    q: 'What should I bring?',
    a: 'Your laptop or phone for the hands-on AI workshop.',
  },
]

function formatDay(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export default function Tickets() {
  // undefined while loading; null when there is no event or it could not be loaded.
  const [event, setEvent] = useState(undefined)

  useEffect(() => {
    eventApi.current().then((res) => setEvent(res.data || null)).catch(() => setEvent(null))
  }, [])

  // Only what staff set on the event is shown.
  const facts = [
    event?.starts_on && {
      label: 'Date',
      value:
        event.ends_on && event.ends_on !== event.starts_on
          ? `${formatDay(event.starts_on)} to ${formatDay(event.ends_on)}`
          : formatDay(event.starts_on),
    },
    event?.time_label && { label: 'Time', value: event.time_label },
    event?.venue && { label: 'Venue', value: event.venue },
    event?.format_label && { label: 'Format', value: event.format_label },
  ].filter(Boolean)
  const faq = event?.venue ? [...FAQ, { q: 'Where is the venue?', a: event.venue }] : FAQ
  const closed = event?.is_open_for_signup === false

  return (
    <main>
      {/* Dark hero band */}
      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-16 md:pb-24">
        <div className="max-w-3xl mx-auto px-margin-mobile text-center">
          <span className="section-eyebrow inline-block border border-primary-fixed/60 px-4 py-1.5 !text-primary-fixed">
            Tickets · Entry is free
          </span>
          <h1 className="mt-6 font-headline font-bold text-4xl md:text-6xl leading-tight">
            Claim your <span className="text-primary-fixed">free seat</span>
          </h1>
          {event?.name && <p className="mt-4 font-headline text-xl md:text-2xl font-bold">{event.name}</p>}
          <p className="mt-5 text-base md:text-lg text-white/80 max-w-xl mx-auto">
            Register once and we will send your pass and joining details by email.
          </p>
        </div>
      </section>

      {facts.length > 0 && (
        <section className="bg-surface-container-low py-8 md:py-10" aria-label="Event details">
          <dl className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop flex flex-wrap justify-center gap-4">
            {facts.map((f) => (
              <div key={f.label} className="card-cut bg-white px-6 py-4 text-center w-full sm:w-64">
                <dt className="font-technical text-[11px] font-bold uppercase tracking-[0.18em] text-on-surface-variant">{f.label}</dt>
                <dd className="mt-2 font-headline text-lg font-bold text-primary">{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <EventAbout event={event} className="px-margin-mobile py-12 md:py-16" />

      {/* Pass + registration form */}
      <section className="bg-white py-16 md:py-24">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-8 lg:gap-12 items-start">
          <GeneralPassCard />
          {event === undefined ? (
            <p className="text-on-surface-variant" role="status">Loading…</p>
          ) : closed ? (
            <p className="card-cut bg-surface-container-low p-8 text-center text-on-surface-variant" role="status">
              Sign-ups for this event are closed.
            </p>
          ) : (
            <FreeSeatForm eventSlug={event?.slug} />
          )}
        </div>
      </section>

      {/* FAQ on lime band */}
      <section className="bg-primary-fixed py-16 md:py-24">
        <div className="max-w-2xl mx-auto px-margin-mobile">
          <div className="text-center mb-10">
            <p className="section-eyebrow !text-on-primary-fixed">FAQ</p>
            <h2 className="mt-2 font-headline font-bold text-3xl md:text-4xl text-on-primary-fixed">Good to know</h2>
          </div>
          <div className="space-y-3">
            {faq.map((item) => (
              <details key={item.q} className="group card-cut bg-white px-6 py-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 font-headline font-bold text-primary">
                  {item.q}
                  <span className="material-symbols-outlined transition-transform group-open:rotate-180" aria-hidden="true">
                    expand_more
                  </span>
                </summary>
                <p className="mt-3 text-sm text-on-surface-variant leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
