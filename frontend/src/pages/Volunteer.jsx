import { Link } from 'react-router-dom'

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

const PERKS = [
  { title: 'Certificate', text: 'A volunteer certificate from Ummah Tech Fest.' },
  { title: 'Network', text: 'Meet speakers, partners and the organising team.' },
  { title: 'Experience', text: 'Real event experience for your CV.' },
  { title: 'Souvenirs', text: 'Ummah Tech Fest T-shirt and stickers.' },
]

export default function Volunteer() {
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

      <section className="bg-white py-16 md:py-20 px-margin-mobile md:px-margin-desktop" aria-labelledby="volunteer-perks">
        <div className="max-w-container-max mx-auto">
          <div className="text-center mb-10">
            <p className="section-eyebrow mb-3">What you get</p>
            <h2 id="volunteer-perks" className="headline-lg text-primary">More than a day out</h2>
          </div>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PERKS.map((p) => (
              <div key={p.title} className="card-cut bg-surface-container-high p-6">
                <dt className="headline-sm text-primary-ink mb-2">{p.title}</dt>
                <dd className="body-md text-on-surface-variant">{p.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="bg-primary-fixed py-16 md:py-20 px-margin-mobile md:px-margin-desktop">
      <section className="card-cut bg-white p-10 text-center max-w-3xl mx-auto" data-aos="zoom-in">
        <h2 className="headline-sm text-primary mb-4">Ready to join?</h2>
        <p className="body-md text-on-surface-variant mb-8 max-w-xl mx-auto">
          Each person may apply once. Submit your skills, availability, and preferred pathways — our team will review and follow up by email.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/volunteer/apply"
            className="btn-primary btn-cutout-corner inline-flex px-10 py-4 label-md font-black uppercase tracking-widest"
          >
            Apply now
          </Link>
        </div>
        <p className="body-md text-on-surface-variant mt-6 text-sm">
          No account or ticket needed. We use your email to send updates and a private link to check your application.
        </p>
      </section>
      </div>
    </main>
  )
}
