/**
 * Dark forest title band used at the top of inner pages (design prototype).
 * title is a node so callers can highlight a word with <span className="text-primary-fixed">.
 */
export default function PageHeroBand({ eyebrow, title, subtitle, align = 'center', children }) {
  const centered = align === 'center'
  return (
    <section className="bg-forest-deep text-white pt-28 md:pt-36 pb-12 md:pb-16">
      <div className={`max-w-3xl mx-auto px-margin-mobile ${centered ? 'text-center' : 'text-left'}`}>
        {eyebrow && (
          <span className="section-eyebrow inline-block border border-primary-fixed/60 px-4 py-1.5 !text-primary-fixed">
            {eyebrow}
          </span>
        )}
        <h1 className="mt-5 font-headline font-bold text-3xl md:text-5xl leading-tight">{title}</h1>
        {subtitle && (
          <p className={`mt-4 text-base md:text-lg text-white/80 ${centered ? 'max-w-xl mx-auto' : 'max-w-xl'}`}>{subtitle}</p>
        )}
        {children}
      </div>
    </section>
  )
}
