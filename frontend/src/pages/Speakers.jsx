import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cmsApi } from '../api/client'
import SpeakerBioModal from '../components/SpeakerBioModal'
import SpeakerCard from '../components/SpeakerCard'
import { groupSpeakers } from '../config/speakerGroups'

export default function Speakers() {
  const [speakers, setSpeakers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    cmsApi
      .publicSpeakers()
      .then((res) => setSpeakers(res.data || []))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main>
      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-16 md:pb-20 text-center">
        <div className="px-margin-mobile md:px-margin-desktop max-w-3xl mx-auto">
          <span className="inline-block border border-primary-fixed/50 px-4 py-1.5 mb-6 font-technical font-bold text-primary-fixed tracking-[0.18em] uppercase text-[11px] md:text-xs">
            Speakers · Ummah Tech Fest 2027
          </span>
          <h1 className="text-4xl md:text-6xl font-headline font-bold leading-tight mb-5">
            Inspiring voices, <span className="text-primary-fixed">real impact</span>
          </h1>
          <p className="text-white/80 text-base md:text-lg">
            Meet the people leading our panel discussion and hands-on AI workshop.
          </p>
        </div>
      </section>

      <section className="bg-white py-16 md:py-24">
        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
          {loading && <p className="text-center text-on-surface-variant">Loading speakers…</p>}
          {!loading && loadError && (
            <p className="text-center text-on-surface-variant">Unable to load speakers right now. Please refresh the page.</p>
          )}
          {!loading && !loadError && speakers.length === 0 && (
            <p className="text-center text-on-surface-variant">Speakers will be announced soon.</p>
          )}
          {groupSpeakers(speakers).map((g, i) => (
            <div key={g.value} className={i > 0 ? 'mt-20 md:mt-28' : ''}>
              <div className="text-center mb-10 md:mb-12">
                <p className="section-eyebrow mb-3">{g.eyebrow}</p>
                <h2 className="headline-lg text-primary">{g.heading}</h2>
              </div>
              <div className="flex flex-wrap justify-center gap-x-6 gap-y-12">
                {g.speakers.map((s) => (
                  <SpeakerCard key={s.id} speaker={s} showSocials onClick={() => setSelected(s)} className="w-[44vw] max-w-[240px] sm:w-[230px]" />
                ))}
              </div>
            </div>
          ))}
          {!loading && !loadError && speakers.length > 0 && !speakers.some((s) => s.group === 'moderator') && (
            <div className="mt-20 md:mt-28 text-center">
              <p className="section-eyebrow mb-3">Hosting the day</p>
              <h2 className="headline-lg text-primary mb-10 md:mb-12">MC &amp; moderator</h2>
              <ul className="flex flex-wrap justify-center gap-6">
                {['Master of Ceremonies', 'Panel moderator'].map((role) => (
                  <li key={role} className="card-cut w-[44vw] max-w-[240px] sm:w-[230px] bg-surface-container-high px-4 py-8">
                    <p className="font-headline font-bold text-primary">{role}</p>
                    <p className="mt-2 text-sm text-on-surface-variant">To be announced</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="text-center mt-16">
            <Link to="/speaker/apply" className="inline-flex items-center justify-center border border-primary text-primary hover:bg-primary hover:text-white transition-colors px-8 py-3 uppercase tracking-widest font-technical font-bold text-xs md:text-sm">
              Apply to speak
            </Link>
          </div>
        </div>
      </section>

      <SpeakerBioModal isOpen={!!selected} onClose={() => setSelected(null)} speaker={selected} />
    </main>
  )
}
