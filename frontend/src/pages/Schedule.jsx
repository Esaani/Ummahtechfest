import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { cmsApi, eventApi } from '../api/client'
import SessionModal from '../components/SessionModal'

function toModalSession(s) {
  return {
    id: s.slug,
    time: s.time_label,
    location: s.location || '',
    track: s.track_label || '',
    title: s.title,
    description: s.description || s.subtitle || '',
    outcomes: s.outcomes || [],
    speaker: s.speaker,
  }
}

function formatDay(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export default function Schedule() {
  const [event, setEvent] = useState(null)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedSession, setSelectedSession] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    cmsApi
      .publicSchedule()
      .then((res) => setSessions(res.data || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false))
  }, [])

  // Date and venue come from the event record (admin), never typed into the page.
  useEffect(() => {
    eventApi.current().then((res) => setEvent(res.data || null)).catch(() => setEvent(null))
  }, [])
  const facts = [
    event?.starts_on && { label: 'Date', value: formatDay(event.starts_on) },
    event?.time_label && { label: 'Time', value: event.time_label },
    event?.venue && { label: 'Venue', value: event.venue },
    event?.format_label && { label: 'Format', value: event.format_label },
  ].filter(Boolean)

  // One afternoon: every published session in time order (no day tabs or track filters).
  const filtered = useMemo(() => {
    return [...sessions].sort((a, b) => {
      const d = (a.event_day || 1) - (b.event_day || 1)
      if (d !== 0) return d
      const t = (a.starts_at_time || '').localeCompare(b.starts_at_time || '')
      return t !== 0 ? t : a.sort_order - b.sort_order
    })
  }, [sessions])

  const groupedByTime = useMemo(() => {
    const map = new Map()
    filtered.forEach((s) => {
      const key = s.starts_at_time
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(s)
    })
    return [...map.entries()]
  }, [filtered])

  const openSession = (s) => {
    if (s.item_type === 'break') return
    setSelectedSession(toModalSession(s))
    setIsModalOpen(true)
  }

  return (
    <main className="pb-20">
      <SessionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} session={selectedSession} />

      <section className="bg-forest-deep text-white pt-28 md:pt-36 pb-14 md:pb-20" data-aos="fade-up">
       <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 text-center md:text-left">
          <div className="max-w-2xl mx-auto md:mx-0">
            <span className="font-technical font-bold text-primary-fixed tracking-[0.18em] uppercase mb-4 block text-xs md:text-sm">Programme</span>
            <h1 className="text-4xl md:text-6xl font-headline font-bold text-white mb-6">
              One afternoon. <span className="text-primary-fixed">Real skills.</span>
            </h1>
            <p className="body-md md:body-lg text-white/80 px-4 md:px-0">
              Talks, a panel discussion and a hands-on AI workshop. Here is how the afternoon runs.
            </p>
          </div>
        </div>
       </div>
      </section>

      {facts.length > 0 && (
        <section className="bg-primary-fixed py-10 md:py-14" aria-label="Event facts">
          <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {facts.map((g) => (
              <div key={g.label} className="card-cut bg-white px-5 py-5 text-center">
                <p className="font-technical text-[11px] font-bold uppercase tracking-[0.18em] text-on-surface-variant">{g.label}</p>
                <p className="mt-2 font-headline text-lg md:text-xl font-bold text-primary">{g.value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="bg-background py-14 md:py-20 px-margin-mobile md:px-margin-desktop">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10 md:mb-12">
            <p className="section-eyebrow mb-3">Full agenda</p>
            <h2 className="headline-lg text-primary">The programme</h2>
          </div>

          {loading && <p className="body-md text-on-surface-variant text-center">Loading schedule…</p>}

          {!loading && filtered.length === 0 && (
            <div className="card-cut bg-white p-10 text-center">
              <p className="body-md text-on-surface-variant">The agenda will be published soon.</p>
            </div>
          )}

          <ul className="space-y-3">
            {groupedByTime.flatMap(([timeKey, block]) => block.map((s) => ({ s, timeKey }))).map(({ s, timeKey }) => {
              const isBreak = s.item_type === 'break'
              const pill = isBreak ? 'Break' : s.track_label
              const detail = [s.speaker?.name, s.location].filter(Boolean).join(' · ')
              const rowClass = `card-cut flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 px-5 md:px-6 py-4 ${
                isBreak ? 'bg-surface-container-high' : 'bg-white cursor-pointer hover:bg-surface-container-lowest transition-colors'
              } ${s.is_live_highlight ? 'border-l-4 border-l-primary-fixed' : ''}`
              const content = (
                <>
                  <span className="sm:w-52 shrink-0 text-sm font-bold text-primary">{s.time_label || timeKey}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-headline text-base md:text-lg font-bold text-primary">
                      {s.title}
                      {s.is_live_highlight && <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-primary-ink animate-pulse">Live</span>}
                    </span>
                    {s.subtitle && <span className="block text-sm text-on-surface-variant">{s.subtitle}</span>}
                    {detail && <span className="block text-xs text-on-surface-variant mt-1">{detail}</span>}
                  </span>
                  {pill && (
                    <span
                      className="self-start sm:self-center shrink-0 bg-forest text-primary-fixed px-3 py-1 text-[10px] font-bold uppercase tracking-widest"
                      style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)' }}
                    >
                      {pill}
                    </span>
                  )}
                </>
              )
              return (
                <li key={s.id}>
                  {isBreak ? (
                    <div className={rowClass}>{content}</div>
                  ) : (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openSession(s)}
                      onKeyDown={(e) => e.key === 'Enter' && openSession(s)}
                      className={rowClass}
                    >
                      {content}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {event?.venue && (
        <section className="bg-white py-14 md:py-16 px-margin-mobile md:px-margin-desktop" aria-labelledby="getting-there">
          <div className="max-w-3xl mx-auto text-center">
            <p className="section-eyebrow mb-3">Getting there</p>
            <h2 id="getting-there" className="headline-lg text-primary mb-4">{event.venue}</h2>
            <p className="body-md text-on-surface-variant mb-8">Please arrive early for registration.</p>
            <Link to="/tickets" className="btn-primary btn-cutout-corner inline-flex px-10 py-4 font-bold uppercase tracking-widest text-sm">
              Register free
            </Link>
          </div>
        </section>
      )}
    </main>
  )
}
