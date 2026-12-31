import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { cmsApi } from '../api/client'
import DonationWidget from '../components/DonationWidget.jsx'
import DonationModal from '../components/DonationModal.jsx'
import SkeletonImage from '../components/SkeletonImage'
import SpeakerBioModal from '../components/SpeakerBioModal'
import SpeakerCard from '../components/SpeakerCard'
import GeneralPassCard, { GENERAL_PASS } from '../components/GeneralPassCard'
import { useCmsSections } from '../hooks/useCmsSections'
import { keynoteFirst } from '../config/speakerGroups'
import { cmsMediaUrl } from '../utils/mediaUrl'

const DEFAULT_HERO = {
  badge: 'ACCRA, GHANA • JAN 15, 2027',
  headline: 'The Future of',
  headline_highlight: 'Work with AI',
  headline_suffix: '',
  subtitle:
    "An afternoon of expert talks, a panel discussion and a hands-on AI workshop for students, professionals and founders across Africa.",
  subtitle_mobile: "Expert talks, a panel and a hands-on AI workshop in Accra.",
  video_url: '',
  poster_url: '',
}

const DEFAULT_WHY_BUILD = {
  eyebrow: "Who's in the room",
  title: 'Built for everyone shaping',
  title_highlight: "Africa's AI future.",
  cards: [
    { title: 'Students', text: 'Getting ready for a job market reshaped by AI.', leave_with: 'a practical AI skill you can use tomorrow.' },
    { title: 'Young professionals', text: 'Using AI to work smarter in the roles they have today.', leave_with: 'tools to save hours every week.' },
    { title: 'Founders', text: 'Building products and businesses with AI at the core.', leave_with: 'ideas and contacts to grow faster.' },
    { title: 'Community leaders', text: 'Bringing digital skills to the people they serve.', leave_with: 'a network of partners to work with.' },
  ],
}

/** Shown behind the hero when no photo, slides or video is set in the CMS. */
const HERO_FALLBACK_IMAGE = '/assets/images/ghana-2026-event.jpg'

/** Card photos used only when a card has no image set in the CMS (matched by title keyword). */
const WHY_CARD_FALLBACKS = [
  { match: /platform/i, src: '/assets/images/platform-shift.jpg' },
  { match: /guardian/i, src: '/assets/images/guardians-of-tech.jpg' },
  { match: /standard/i, src: '/assets/images/ummah-standard.jpg' },
]

/** Gallery stays off until real event photos are ready (owner's PDF, 2026-12-28). */
const SHOW_GALLERY = false

const GALLERY_IMAGES = [
  { src: '/assets/images/platform-shift.jpg', alt: 'Attendees at Ummah Tech Fest' },
  { src: '/assets/images/ghana-2026-event.jpg', alt: 'Speaker on the Ummah Tech Fest main stage' },
  { src: '/assets/images/tickets-event.jpg', alt: 'Attendees laughing before a session' },
  { src: '/assets/images/guardians-of-tech.jpg', alt: 'Two attendees working through a problem together' },
  { src: '/assets/images/ummah-standard.jpg', alt: 'Ummah Tech Fest community' },
]

const DEFAULT_PARTNERS = {
  title: 'Partners & Supporters',
  names: [],
}

const DEFAULT_CTA = {
  badge: '',
  headline: 'Build it with us',
  body: '',
  button_text: '',
  button_url: '/volunteer/apply',
}

const DEFAULT_SPEAKERS = [
  {
    id: 'default-1',
    name: 'Ibrahim Mansour',
    role: 'CTO @ HALAL AI',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqTgN95a6yn9xwWWqeqejPPtdw-cwCHAXciweIRsMwrXpdwuLrSxH_X63I3sQjLM2WM3LsTiW8g61_tHr04QrzFClaJfHp6L79N8eHghjWAgQhWTXRVY2nrjvygQ9919hL_Y5GcTpHsy6xP7AiEVThRW00kC1kAHNvgTxypQrrRuZjv1A1SrrA6v4xEvsmgubWyB0bbSU1u7YZFdrTFHOEBb8g2E4oIsCARNVlDTLtaB7L_xMz-8C1hj5aiqe0AwT5Z3tQFnNQmvo',
    bio: 'Ibrahim Mansour is the CTO of HALAL AI, pioneering ethical AI models built on Islamic principles and modern machine learning frameworks. He has over a decade of experience in machine learning and data infrastructure.'
  },
  {
    id: 'default-2',
    name: 'Amina Asante',
    role: 'Lead Dev @ EthioChain',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBPWjqckz1gnKbmGg4e2basC3v_phddOPw1Z4UxVu5nM7aaBN-x1c-JlBQfkIuuhKP079EETqkmK0T5vCAmUEoyd8aGf1HC6taxCVCv2I_EjN6Ll9p2vJICkvnRZzZ3bK8IfoHpQnGqHfJBL237GCTf5ez_1MWB90NO9bEGHWUOy3rLTuSTYiaFIFUNiS6Zaf7LMRi8b756izXB1wGx2EDFXUNgFEssErgKmx4xY-fxe7xY_4xtIJJp5QeqQrLDnsjKcz6HNQ-SF_0',
    bio: 'Amina Asante is the Lead Developer at EthioChain. She builds scalable, decentralized smart contracts for the future of ethical African fintech, focusing on microfinance and peer-to-peer economic networks.'
  },
  {
    id: 'default-3',
    name: 'Yusuf Osei',
    role: 'Founder @ AccraData',
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCtvxwpKcSNPZH1odV5tKDI9jOyetIneUw2p9VrdzN6ozc_NFWtMrqTYwbPx8XjyGCx0F6rbsxwSQhGWYF70aCfhaol__XO3W01n_F4i77hvtBwFXz8FZ-UTwmRdobxQpOfGXEaWJx9baDXh7Usco5iLMHuB4ljkNaVTlyt5sn4vEBvEpx0mOkEP0v98UOTbxu07Qw_Wh8o6qKaZnGcJSnetAy0q2q3Ti29F-8uWR1XPwPIgzw9r5d9ZYT4rynz2Tqk7-CeRvBHwQc',
    bio: 'Yusuf Osei is the Founder of AccraData. He specializes in helping companies scale their operations through modern data analytics pipelines, distributed systems, and highly optimized search engines.'
  }
]


export default function Home() {
  const { get } = useCmsSections('home')
  const [isDonationModalOpen, setIsDonationModalOpen] = useState(false)
  const hero = { ...DEFAULT_HERO, ...get('home-hero') }
  const whyBuild = { ...DEFAULT_WHY_BUILD, ...get('home-why-build') }
  const partners = { ...DEFAULT_PARTNERS, ...get('home-partners') }
  const finalCta = { ...DEFAULT_CTA, ...get('home-final-cta') }
  const whyCards = whyBuild.cards?.length ? whyBuild.cards : DEFAULT_WHY_BUILD.cards
  const [partnerList, setPartnerList] = useState([])

  useEffect(() => {
    cmsApi
      .publicSponsors('global_partner')
      .then((res) => {
        setPartnerList((res.data || []).filter((s) => s.name))
      })
      .catch(() => {})
  }, [])

  return (
    <main>
      <section className="relative min-h-[90vh] flex items-center py-12 md:py-24 pt-24 md:pt-32 overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none bg-forest-deep overflow-hidden">
          {hero.slides?.length > 1 ? (
            <HeroSlides slides={hero.slides} />
          ) : hero.video_url ? (
            <video
              key={hero.video_url}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              poster={hero.poster_url || undefined}
              className="absolute inset-0 w-full h-full object-cover opacity-60"
            >
              <source src={hero.video_url} type="video/mp4" />
            </video>
          ) : (
            <img
              src={hero.poster_url || HERO_FALLBACK_IMAGE}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-60"
              fetchPriority="high"
            />
          )}
          <div className="absolute inset-0 w-full h-full bg-gradient-to-b from-forest/60 via-forest-deep/55 to-forest-deep/80" />
        </div>

        <div className="relative z-10 w-full px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
          <div className="flex flex-col items-center justify-center max-w-4xl mx-auto h-full text-center">
            <div className="space-y-6 md:space-y-8" data-aos="fade-up">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-forest/80 rounded-sm border border-primary-fixed/30 mx-auto">
                <span className="w-2 h-2 rounded-full bg-primary-fixed animate-pulse" />
                <span className="label-md text-primary-fixed font-semibold uppercase tracking-widest text-[10px] md:text-xs">{hero.badge}</span>
              </div>
              <h1 className="text-4xl md:text-6xl lg:text-7xl font-headline text-white font-bold leading-[1.1] md:leading-[1.1]">
                {hero.headline} <br className="md:hidden" />
                <span className="text-primary-fixed">{hero.headline_highlight}</span>
                {hero.headline_suffix ? ` ${hero.headline_suffix}` : ''}
              </h1>
              <p className="text-sm md:text-base lg:text-lg text-white/85 max-w-xl mx-auto px-4 md:px-0">
                <span className="md:hidden">{hero.subtitle_mobile || hero.subtitle}</span>
                <span className="hidden md:inline">{hero.subtitle}</span>
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/tickets" className="btn-primary btn-cutout-corner w-full sm:w-auto px-10 py-4 font-bold uppercase tracking-widest text-sm text-center">
                  Register Free
                </Link>
                <Link to="/volunteer/apply" className="w-full sm:w-auto border border-white/80 text-white hover:bg-white hover:text-forest-deep transition-colors px-8 py-4 font-technical font-bold uppercase tracking-widest flex items-center justify-center gap-2 text-sm">
                  Apply to Volunteer
                </Link>
                <Link to="/schedule" className="hidden md:inline-flex border border-white/80 text-white hover:bg-white hover:text-forest-deep transition-colors px-8 py-4 font-technical font-bold uppercase tracking-widest items-center justify-center gap-2 text-sm">
                  View Agenda
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 md:py-10 bg-white border-y border-outline-variant/20 overflow-hidden">
        {partnerList.length === 0 ? null : partnerList.length <= 5 ? (
          <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop flex flex-col md:flex-row items-center justify-center gap-4 md:gap-12">
            <p className="section-eyebrow">{partners.title}</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
              {partnerList.map((p) => (
                <li key={p.id || p.name} className="text-base md:text-xl font-headline font-bold text-primary/60">
                  <PartnerMark partner={p} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <p className="text-center section-eyebrow mb-6">{partners.title}</p>
            <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_10%,white_90%,transparent)]">
              <div className="flex items-center gap-16 md:gap-24 w-max animate-marquee">
                {[...partnerList, ...partnerList].map((p, i) => (
                  <div key={`${p.id || p.name}-${i}`} className="text-sm md:text-xl font-headline text-primary/60 whitespace-nowrap">
                    <PartnerMark partner={p} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      <section className="bg-surface-container-high py-16 md:py-24">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="mb-12 md:mb-16 text-center" data-aos="fade-up">
          <p className="section-eyebrow mb-3">{whyBuild.eyebrow || "Who's in the room"}</p>
          <h2 className="headline-lg text-primary">
            {whyBuild.title} <span className="text-primary-ink">{whyBuild.title_highlight}</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-gutter">
          {whyCards.map((card, i) => (
            <div
              key={i}
              className="card-cut group overflow-hidden bg-white hover:bg-surface-container-lowest transition-colors duration-300"
              data-aos="fade-up"
              data-aos-delay={i * 100}
            >
              {(() => {
                const src = cmsMediaUrl(card.image_url, '') || WHY_CARD_FALLBACKS.find((f) => f.match.test(card.title || ''))?.src || ''
                const imgSrc = src
                  ? src.startsWith('http') ? `${src}${src.includes('?') ? '&' : '?'}w=800` : src
                  : undefined
                if (!imgSrc) return null
                return (
                  <SkeletonImage
                    src={imgSrc}
                    alt={card.title}
                    className="aspect-video"
                    imgClassName="object-cover transition-transform duration-500 md:group-hover:scale-110"
                    loading="lazy"
                  />
                )
              })()}
              <div className="p-6 md:p-8 text-center">
                <h4 className="headline-sm text-primary mb-3 text-lg md:text-xl">{card.title}</h4>
                <p className="body-md text-on-surface-variant text-sm md:text-base">{card.text}</p>
                {card.leave_with && (
                  <p className="mt-4 text-sm text-primary">
                    <span className="font-technical font-bold uppercase tracking-widest text-[11px] block mb-1">You&apos;ll leave with</span>
                    {card.leave_with}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      </section>

      <Speakers />
      <AgendaPreview />
      <Waitlist />
      <AttendeeVoices />
      {SHOW_GALLERY && <Gallery />}
      <FinalCta cta={finalCta} onDonateClick={() => setIsDonationModalOpen(true)} />
      <DonationModal isOpen={isDonationModalOpen} onClose={() => setIsDonationModalOpen(false)} />
    </main>
  )
}

function AttendeeVoices() {
  const [voices, setVoices] = useState([])

  useEffect(() => {
    cmsApi
      .publicVoices()
      .then((res) => setVoices(res.data || []))
      .catch(() => {})
  }, [])

  if (voices.length === 0) return null

  return (
    <section className="bg-primary-fixed py-16 md:py-24 overflow-hidden">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="mb-10 md:mb-14 text-center" data-aos="fade-up">
          <p className="section-eyebrow mb-3">What we&apos;re building for you</p>
          <h2 className="headline-lg text-on-primary-fixed">From our team</h2>
        </div>
        <div className={`grid grid-cols-1 gap-6 md:gap-8 ${voices.length >= 3 ? 'md:grid-cols-3' : voices.length === 2 ? 'md:grid-cols-2' : 'max-w-xl mx-auto'}`}>
          {voices.map((v, i) => (
            <div
              key={v.id || i}
              className="card-cut bg-white p-6 md:p-8 relative flex flex-col"
              data-aos="fade-up"
              data-aos-delay={i * 100}
            >
              <p className="text-on-surface text-base md:text-lg mb-6 flex-grow">&ldquo;{v.quote}&rdquo;</p>
              <div className="flex items-center gap-4">
                {v.image ? (
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-surface-variant overflow-hidden shrink-0">
                    <img alt={v.name} className="w-full h-full object-cover" src={v.image} loading="lazy" />
                  </div>
                ) : null}
                <div>
                  <h5 className="font-headline font-bold text-primary text-sm md:text-base">{v.name}</h5>
                  {v.role && <p className="text-xs md:text-sm text-on-surface-variant">{v.role}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Gallery() {
  return (
    <section className="bg-white py-16 md:py-24 overflow-hidden" aria-labelledby="gallery-heading">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="mb-10 md:mb-12 text-center" data-aos="fade-up">
          <p className="section-eyebrow mb-3">Gallery</p>
          <h2 id="gallery-heading" className="headline-lg text-primary">Moments from our community</h2>
        </div>
        <div className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2" data-aos="fade-up">
          {GALLERY_IMAGES.map((img) => (
            <div key={img.src} className="card-cut shrink-0 snap-start w-[78%] sm:w-[46%] lg:w-[31%] aspect-[4/3] bg-forest overflow-hidden">
              <img src={img.src} alt={img.alt} loading="lazy" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function SpeakerCardSkeleton() {
  return (
    <div className="w-[220px] sm:w-[230px] shrink-0 animate-pulse">
      <div className="border-[3px] border-primary-fixed/50 bg-white">
        <div className="aspect-square w-full bg-surface-container-high" />
      </div>
    </div>
  )
}

function Speakers() {
  const [speakers, setSpeakers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [selectedSpeaker, setSelectedSpeaker] = useState(null)
  const scrollRef = useRef(null)

  useEffect(() => {
    cmsApi
      .publicSpeakers()
      .then((res) => {
        setSpeakers(res.data || [])
        setLoadError(false)
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false))
  }, [])

  const displaySpeakers = speakers.length > 0 ? keynoteFirst(speakers) : DEFAULT_SPEAKERS

  const scrollBy = (direction) => {
    const el = scrollRef.current
    if (!el) return
    const cardWidth = window.innerWidth < 640 ? 220 : 230
    const gap = 24
    el.scrollBy({ left: direction * (cardWidth + gap), behavior: 'smooth' })
  }

  return (
    <section id="speakers" className="py-20 md:py-28 bg-white scroll-mt-20">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="mb-12 md:mb-14 max-w-3xl mx-auto text-center" data-aos="fade-up">
          <p className="section-eyebrow mb-3">Speakers</p>
          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-4 leading-tight">
            Inspiring voices, real impact
          </h2>
          <p className="body-md text-on-surface-variant text-sm md:text-base mb-8">
            Connect with entrepreneurs, creators, engineers, and changemakers who are driving innovation across industries. Our speakers share authentic stories, lessons learned, and actionable knowledge to help you grow, build, and lead with purpose.
          </p>
          <Link to="/speaker/apply" className="inline-flex items-center justify-center border border-primary text-primary hover:bg-primary hover:text-white transition-colors px-8 py-3 uppercase tracking-widest font-technical font-bold text-xs md:text-sm">
            Apply to speak
          </Link>
        </div>

        {loading && (
          <div className="flex gap-6 overflow-x-auto pb-6 pt-2 no-scrollbar justify-center">
            <SpeakerCardSkeleton />
            <SpeakerCardSkeleton />
            <SpeakerCardSkeleton />
          </div>
        )}

        {!loading && loadError && (
          <p className="text-center body-md text-on-surface-variant py-8">
            Unable to load speakers right now. Please refresh the page.
          </p>
        )}

        {!loading && !loadError && (
          <div
            ref={scrollRef}
            className={`flex gap-6 overflow-x-auto pb-6 pt-2 snap-x snap-mandatory scroll-smooth no-scrollbar ${
              displaySpeakers.length <= 4 ? 'justify-center' : ''
            }`}
            data-aos="fade-up"
          >
            {displaySpeakers.map((s, i) => (
              <SpeakerCard
                key={s.id || i}
                speaker={s}
                onClick={() => setSelectedSpeaker(s)}
                className="w-[220px] sm:w-[230px] shrink-0 snap-start"
              />
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-center items-center gap-4" data-aos="fade-up">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="w-11 h-11 btn-cutout-corner bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim flex items-center justify-center transition-colors duration-200"
            aria-label="Previous speakers"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="w-11 h-11 btn-cutout-corner bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim flex items-center justify-center transition-colors duration-200"
            aria-label="Next speakers"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      </div>

      <SpeakerBioModal
        isOpen={!!selectedSpeaker}
        onClose={() => setSelectedSpeaker(null)}
        speaker={selectedSpeaker}
      />
    </section>
  )
}

const FALLBACK_AGENDA = []

function AgendaPreview() {
  const [items, setItems] = useState(FALLBACK_AGENDA)

  useEffect(() => {
    cmsApi
      .publicSchedule(true)
      .then((res) => {
        if (res.data?.length) {
          setItems(
            res.data.map((a) => ({
              day: a.day || a.day_label,
              title: a.title,
              desc: a.desc || a.subtitle,
              time: a.time || a.time_label,
              live: a.live || a.is_live_highlight,
            })),
          )
        }
      })
      .catch(() => {})
  }, [])

  return (
    <section className="bg-surface-container-high py-20 md:py-28">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="text-center mb-10 md:mb-14" data-aos="fade-up">
          <p className="section-eyebrow mb-3">Programme</p>
          <h2 className="headline-lg text-primary mb-4">One afternoon. Real skills.</h2>
          <p className="body-md text-on-surface-variant text-sm md:text-base max-w-2xl mx-auto">
            Talks, a panel discussion and a hands-on AI workshop. Here is how the afternoon runs.
          </p>
        </div>
        {items.length === 0 && (
          <p className="text-center text-on-surface-variant">The agenda will be published soon.</p>
        )}
        {items.length > 0 && (
        <div className="max-w-3xl mx-auto border-t border-outline-variant" data-aos="fade-up">
          {items.map((a, i) => (
            <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-8 py-5 border-b border-outline-variant">
              <div className="sm:w-40 shrink-0">
                <span className={`font-technical font-bold text-sm text-primary ${a.live ? 'animate-pulse' : ''}`}>
                  {a.time || `Day ${a.day}`}
                </span>
              </div>
              <div>
                <h4 className="font-headline font-bold text-primary text-base md:text-lg">{a.title}</h4>
                <p className="text-sm text-on-surface-variant">{a.desc}</p>
              </div>
            </div>
          ))}
        </div>
        )}
        <div className="text-center mt-10">
          <Link to="/schedule" className="inline-flex items-center gap-3 border border-primary text-primary hover:bg-primary hover:text-white transition-colors px-8 py-3 uppercase tracking-widest font-technical font-bold text-xs md:text-sm">
            Full schedule
            <span className="material-symbols-outlined text-base">arrow_forward</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

function Waitlist() {
  return (
    <section id="tickets" className="bg-white py-16 md:py-24 scroll-mt-20">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="text-center mb-10 md:mb-12" data-aos="fade-up">
          <p className="section-eyebrow mb-3">Tickets</p>
          <h2 className="headline-lg text-primary mb-4">Entry is free. Seats are limited.</h2>
          <p className="text-on-surface-variant max-w-md mx-auto text-sm md:text-base">
            {GENERAL_PASS.capacity.replace(' · ', ', plus ')}.
          </p>
        </div>
        <div className="max-w-xl mx-auto" data-aos="zoom-in">
          <GeneralPassCard>
            <Link to="/tickets" className="mt-8 w-full btn-primary py-4 text-center block">
              Register for free
            </Link>
          </GeneralPassCard>
        </div>
      </div>
    </section>
  )
}

function FinalCta({ cta, onDonateClick }) {
  const cardClass = 'card-cut bg-white p-6 md:p-8 text-center transition-colors hover:bg-surface-container-lowest flex flex-col items-center justify-center'
  return (
    <section className="bg-primary-fixed py-16 md:py-24">
      <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
        <div className="text-center mb-10 md:mb-12 max-w-3xl mx-auto">
          {cta.badge && <p className="section-eyebrow mb-3">{cta.badge}</p>}
          <h2 className="headline-lg text-on-primary-fixed mb-4">{cta.headline}</h2>
          {cta.body && <p className="text-on-primary-fixed/80 text-sm md:text-base">{cta.body}</p>}
        </div>
        {cta.button_text && (
          <div className="text-center -mt-4 mb-10 md:mb-12">
            <Link
              to={cta.button_url || '/volunteer/apply'}
              className="inline-flex items-center justify-center bg-forest-deep text-white hover:bg-forest px-10 py-4 font-technical font-bold uppercase tracking-widest text-sm btn-cutout-corner transition-colors"
            >
              {cta.button_text}
            </Link>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <Link to="/sponsor" className={cardClass}>
            <h3 className="headline-sm text-primary mb-2">Sponsor &rarr;</h3>
            <p className="text-sm text-on-surface-variant">Put your brand in front of Africa&apos;s next AI talent.</p>
          </Link>
          <Link to="/speaker/apply" className={cardClass}>
            <h3 className="headline-sm text-primary mb-2">Speak &rarr;</h3>
            <p className="text-sm text-on-surface-variant">Share what you know on stage or in a workshop.</p>
          </Link>
          <Link to="/volunteer/apply" className={cardClass}>
            <h3 className="headline-sm text-primary mb-2">Volunteer &rarr;</h3>
            <p className="text-sm text-on-surface-variant">Help run the day and meet the community.</p>
          </Link>
        </div>

        {/* Giving money is kept apart from the ways to take part, so it is not mistaken for one of them. */}
        <div className="card-cut mt-8 flex flex-col items-center gap-6 bg-forest-deep p-6 text-center text-white md:flex-row md:justify-between md:p-10 md:text-left">
          <div>
            <h3 className="font-headline text-2xl md:text-3xl font-bold text-primary-fixed">Support the festival</h3>
            <p className="mt-2 text-sm md:text-base text-white/80">Your gift helps pay for food, souvenirs, banners and media coverage on the day.</p>
          </div>
          <button
            type="button"
            onClick={onDonateClick}
            className="btn-primary btn-cutout-corner inline-flex w-full shrink-0 items-center justify-center gap-3 px-12 py-5 text-base font-bold uppercase tracking-widest md:w-auto"
          >
            <span className="material-symbols-outlined" aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
            Donate now
          </button>
        </div>
      </div>
    </section>
  )
}

/** A partner's logo when staff have uploaded one, otherwise the name. */
function PartnerMark({ partner }) {
  const [failed, setFailed] = useState(false)
  const src = cmsMediaUrl(partner.logo, '')
  if (!src || failed) return partner.name
  return (
    <img
      src={src}
      alt={partner.name}
      className="h-16 md:h-20 w-auto max-w-[220px] object-contain"
      onError={() => setFailed(true)}
    />
  )
}

function HeroSlides({ slides }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000)
    return () => clearInterval(id)
  }, [slides.length])
  return (
    <>
      {slides.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${i === index ? 'opacity-60' : 'opacity-0'}`}
        />
      ))}
    </>
  )
}
