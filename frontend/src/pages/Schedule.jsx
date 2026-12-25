import { useEffect, useMemo, useState } from 'react'
import { cmsApi } from '../api/client'
import SessionModal from '../components/SessionModal'
import { SCHEDULE_DAY_OPTIONS, SCHEDULE_TRACK_OPTIONS } from '../config/adminOptions'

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

export default function Schedule() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeDay, setActiveDay] = useState(1)
  const [activeTrack, setActiveTrack] = useState('')
  const [selectedSession, setSelectedSession] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    cmsApi
      .publicSchedule()
      .then((res) => setSessions(res.data || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false))
  }, [])

  const days = useMemo(() => {
    const fromData = [...new Set(sessions.map((s) => s.event_day))].sort((a, b) => a - b)
    if (fromData.length) return fromData
    return SCHEDULE_DAY_OPTIONS.map((d) => d.value)
  }, [sessions])

  useEffect(() => {
    if (days.length && !days.includes(activeDay)) setActiveDay(days[0])
  }, [days, activeDay])

  const dayMeta = (dayNum) => {
    const sample = sessions.find((s) => s.event_day === dayNum)
    const preset = SCHEDULE_DAY_OPTIONS.find((d) => d.value === dayNum)
    return {
      label: preset?.label || `Day ${dayNum}`,
      date: sample?.day_date_label || '',
    }
  }

  const filtered = useMemo(() => {
    return sessions
      .filter((s) => s.event_day === activeDay)
      .filter((s) => !activeTrack || s.track === activeTrack)
      .sort((a, b) => {
        const t = a.starts_at_time.localeCompare(b.starts_at_time)
        return t !== 0 ? t : a.sort_order - b.sort_order
      })
  }, [sessions, activeDay, activeTrack])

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

  const trackFilters = SCHEDULE_TRACK_OPTIONS.filter((t) => t.value)

  // At-a-glance facts derived from the published schedule (nothing hard-coded)
  const glance = useMemo(() => {
    if (!sessions.length) return []
    const dates = days.map((d) => sessions.find((s) => s.event_day === d)?.day_date_label).filter(Boolean)
    const dateText = dates.length > 1 ? `${dates[0]} – ${dates[dates.length - 1]}` : dates[0] || ''
    const tracks = new Set(sessions.map((s) => s.track).filter(Boolean))
    const talks = sessions.filter((s) => s.item_type !== 'break').length
    return [
      dateText && { label: 'Dates', value: dateText },
      { label: 'Days', value: String(days.length) },
      { label: 'Sessions', value: String(talks) },
      tracks.size > 0 && { label: 'Tracks', value: String(tracks.size) },
    ].filter(Boolean)
  }, [sessions, days])

  return (
    <main className="pb-20">
      <SessionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} session={selectedSession} />

      <section className="bg-forest-deep text-white pt-28 md:pt-36" data-aos="fade-up">
       <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 text-center md:text-left">
          <div className="max-w-2xl mx-auto md:mx-0">
            <span className="font-technical font-bold text-primary-fixed tracking-[0.18em] uppercase mb-4 block text-xs md:text-sm">Event Timeline</span>
            <h1 className="text-4xl md:text-6xl font-headline font-bold text-white mb-6">
              Summit <span className="text-primary-fixed">Agenda</span>
            </h1>
            <p className="body-md md:body-lg text-white/80 px-4 md:px-0">
              Three days of deep dives into ethical technology, Ghanaian innovation, and the global Muslim tech ecosystem.
            </p>
          </div>
          <div className="flex flex-wrap justify-center md:justify-start gap-3">
            <button
              type="button"
              onClick={() => setActiveTrack('')}
              className={`px-4 md:px-5 py-2 label-md text-xs ${
                !activeTrack ? 'bg-primary-fixed text-on-primary-fixed' : 'border border-white/30 text-white hover:border-primary-fixed hover:text-primary-fixed'
              }`}
            >
              All Tracks
            </button>
            {trackFilters.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setActiveTrack(t.value)}
                className={`px-4 md:px-5 py-2 label-md text-xs ${
                  activeTrack === t.value ? 'bg-primary-fixed text-on-primary-fixed' : 'border border-white/30 text-white hover:border-primary-fixed hover:text-primary-fixed'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 flex border-b border-white/20 overflow-x-auto no-scrollbar">
          {days.map((d) => {
            const meta = dayMeta(d)
            return (
              <button
                key={d}
                type="button"
                onClick={() => setActiveDay(d)}
                className={`px-6 md:px-8 py-4 headline-sm whitespace-nowrap text-lg md:text-2xl ${
                  activeDay === d
                    ? 'text-primary-fixed border-b-4 border-primary-fixed'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {meta.label}
                {meta.date && (
                  <span className="block label-md text-white/60 text-[10px] md:text-sm">{meta.date}</span>
                )}
              </button>
            )
          })}
        </div>
       </div>
      </section>

      {glance.length > 0 && (
        <section className="bg-primary-fixed py-10 md:py-14" aria-label="Schedule at a glance">
          <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {glance.map((g) => (
              <div key={g.label} className="card-cut bg-white px-5 py-5 text-center">
                <p className="font-technical text-[11px] font-bold uppercase tracking-[0.18em] text-on-surface-variant">{g.label}</p>
                <p className="mt-2 font-headline text-lg md:text-xl font-bold text-primary">{g.value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12 md:mt-16 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-8 md:space-y-12">
        {loading && <p className="body-md text-on-surface-variant text-center">Loading schedule…</p>}

        {!loading && filtered.length === 0 && (
          <div className="card-cut bg-white p-10 text-center">
            <p className="body-md text-on-surface-variant">No sessions published for this day yet. Check back soon.</p>
          </div>
        )}

        {groupedByTime.map(([timeKey, block]) => (
          <div key={timeKey} className="grid grid-cols-1 md:grid-cols-[120px_1fr] gap-4 md:gap-12" data-aos="fade-up">
            <div className="md:pt-2 flex md:flex-col items-baseline md:items-start gap-2">
              <span className="text-2xl md:headline-sm text-primary">{timeKey}</span>
              <span className="label-md text-on-surface-variant uppercase text-[10px] md:text-sm tracking-widest">GMT</span>
            </div>
            <div className="space-y-4">
              {block.map((s) =>
                s.item_type === 'break' ? (
                  <div
                    key={s.id}
                    className="flex items-center gap-4 md:gap-6 py-6 bg-surface-container-high px-6 md:px-8"
                  >
                    <span className="material-symbols-outlined text-secondary-ink text-2xl md:text-3xl">restaurant</span>
                    <span className="text-[10px] md:label-md text-secondary-ink uppercase tracking-[0.2em] font-bold">
                      {s.title}
                    </span>
                  </div>
                ) : (
                  <div
                    key={s.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openSession(s)}
                    onKeyDown={(e) => e.key === 'Enter' && openSession(s)}
                    className={`card-cut bg-white p-6 md:p-8 flex flex-col gap-4 cursor-pointer hover:bg-surface-container-lowest transition-colors ${
                      s.is_live_highlight ? 'border-l-4 border-l-primary-fixed' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      {s.track_label && (
                        <span className="bg-forest text-primary-fixed px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                          {s.track_label}
                        </span>
                      )}
                      {s.is_live_highlight && (
                        <span className="flex items-center gap-1 text-secondary-ink text-[10px] font-bold uppercase animate-pulse">
                          <span className="material-symbols-outlined text-sm">podcasts</span>
                          Live
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl md:headline-md text-primary">{s.title}</h3>
                    {s.subtitle && <p className="text-sm md:body-md text-on-surface-variant">{s.subtitle}</p>}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      {s.speaker?.name && (
                        <div className="flex items-center gap-3">
                          {s.speaker.image && (
                            <img src={s.speaker.image} alt="" className="w-10 h-10 rounded-full object-cover" />
                          )}
                          <div>
                            <p className="text-xs md:label-md text-primary font-bold">{s.speaker.name}</p>
                            <p className="text-[10px] text-on-surface-variant">{s.speaker.role}</p>
                          </div>
                        </div>
                      )}
                      <span className="text-sm text-on-surface-variant">{s.time_label}</span>
                    </div>
                    {s.location && (
                      <div className="flex items-center gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-base">location_on</span>
                        <span className="text-[10px] md:label-md">{s.location}</span>
                      </div>
                    )}
                  </div>
                ),
              )}
            </div>
          </div>
        ))}
      </section>
    </main>
  )
}
