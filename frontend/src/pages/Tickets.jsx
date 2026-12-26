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
  {
    q: 'Where is the venue?',
    a: 'Accra AI Community Centre (AICC), Accra, Ghana.',
  },
]

export default function Tickets() {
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
          <p className="mt-5 text-base md:text-lg text-white/80 max-w-xl mx-auto">
            Register once and we will send your pass and joining details by email.
          </p>
        </div>
      </section>

      {/* Pass + registration form */}
      <section className="bg-white py-16 md:py-24">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-8 lg:gap-12 items-start">
          <GeneralPassCard />
          <FreeSeatForm />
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
            {FAQ.map((item) => (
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
