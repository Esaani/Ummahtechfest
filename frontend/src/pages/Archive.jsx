/**
 * Past events. Add an entry per edition once details and photos are ready, then
 * set PAGES.archive.live to true in config/pages.js.
 * Shape: { year, name, venue, image }
 */
const PAST_EVENTS = []

export default function Archive() {
  return (
    <main>
      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-16 md:pb-20 text-center">
        <div className="px-margin-mobile md:px-margin-desktop max-w-3xl mx-auto">
          <p className="font-technical font-bold text-primary-fixed tracking-[0.18em] uppercase text-xs mb-4">The archive</p>
          <h1 className="text-4xl md:text-6xl font-headline font-bold leading-tight mb-5">Past events</h1>
          <p className="text-white/80 text-base md:text-lg">
            Every Ummah Tech Fest so far, with photos and highlights from each edition.
          </p>
        </div>
      </section>

      <section className="bg-white py-16 md:py-24">
        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">
          {PAST_EVENTS.length === 0 ? (
            <p className="text-center text-on-surface-variant">Past events will be added soon.</p>
          ) : (
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {PAST_EVENTS.map((e) => (
                <li key={`${e.year}-${e.name}`} className="card-cut bg-surface-container-high">
                  <img src={e.image} alt={e.name} loading="lazy" className="w-full aspect-[4/3] object-cover" />
                  <div className="p-6">
                    <p className="section-eyebrow mb-2">{e.year}</p>
                    <h2 className="headline-sm text-primary mb-1">{e.name}</h2>
                    <p className="text-sm text-on-surface-variant">{e.venue}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
