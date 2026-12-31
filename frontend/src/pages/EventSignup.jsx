import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, eventApi } from '../api/client'
import EventAbout from '../components/EventAbout'
import FreeSeatForm from '../components/FreeSeatForm'

function formatDay(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

function whenAndWhere(event) {
  const parts = []
  if (event.starts_on) {
    parts.push(
      event.ends_on && event.ends_on !== event.starts_on
        ? `${formatDay(event.starts_on)} to ${formatDay(event.ends_on)}`
        : formatDay(event.starts_on),
    )
  }
  if (event.venue) parts.push(event.venue)
  return parts.join(' · ')
}

/** Sign-up page for one event. Only what the event record holds is shown: nothing is assumed. */
export default function EventSignup() {
  const { slug } = useParams()
  const [event, setEvent] = useState(null)
  const [state, setState] = useState('loading') // loading | ready | missing | failed

  useEffect(() => {
    let live = true
    setState('loading')
    eventApi
      .get(slug)
      .then((res) => {
        if (!live) return
        setEvent(res.data)
        setState('ready')
      })
      .catch((err) => {
        if (live) setState(err instanceof ApiError && err.code === 'NOT_FOUND' ? 'missing' : 'failed')
      })
    return () => {
      live = false
    }
  }, [slug])

  return (
    <main>
      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-12 md:pb-16">
        <div className="max-w-3xl mx-auto px-margin-mobile text-center">
          {state === 'ready' && (
            <>
              <span className="section-eyebrow inline-block border border-primary-fixed/60 px-4 py-1.5 !text-primary-fixed">
                Register your interest
              </span>
              <h1 className="mt-6 font-headline font-bold text-4xl md:text-5xl leading-tight">{event.name}</h1>
              {whenAndWhere(event) && <p className="mt-4 text-base md:text-lg text-white/80">{whenAndWhere(event)}</p>}
            </>
          )}
          {state === 'loading' && <p className="text-white/80" role="status">Loading…</p>}
          {state === 'missing' && <h1 className="font-headline font-bold text-3xl">We could not find this event</h1>}
          {state === 'failed' && <h1 className="font-headline font-bold text-3xl">This page could not load</h1>}
        </div>
      </section>

      <section className="bg-white py-12 md:py-20">
        <div className="max-w-2xl mx-auto px-margin-mobile md:px-margin-desktop">
          {state === 'ready' && <EventAbout event={event} className="mb-10" />}
          {state === 'ready' && event.is_open_for_signup && <FreeSeatForm eventSlug={event.slug} />}
          {state === 'ready' && !event.is_open_for_signup && (
            <p className="text-center text-on-surface-variant" role="status">
              Sign-ups for this event are closed.
            </p>
          )}
          {(state === 'missing' || state === 'failed') && (
            <p className="text-center text-on-surface-variant" role="alert">
              {state === 'missing'
                ? 'Check the link you were given, or '
                : 'Please try again in a moment, or '}
              <Link to="/" className="text-primary-ink underline">go to the home page</Link>.
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
