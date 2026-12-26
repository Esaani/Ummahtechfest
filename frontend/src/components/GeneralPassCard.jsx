/** The free General Attendee Pass summary, shared by the homepage and the Tickets page. */
export const GENERAL_PASS = {
  name: 'General Attendee Pass',
  capacity: '70–80 seats in person · about 100 places online',
  includes: [
    'Keynote and lightning talk',
    'Panel discussion with Q&A',
    'Hands-on AI tools workshop',
    'Coffee break and networking',
    'Group photo',
  ],
}

export default function GeneralPassCard({ className = '', children }) {
  return (
    <div className={`card-cut bg-surface border border-primary-fixed p-6 md:p-8 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-headline text-2xl font-bold text-primary">{GENERAL_PASS.name}</h3>
        <span className="shrink-0 bg-primary-fixed text-on-primary-fixed px-3 py-1 text-[10px] font-bold uppercase tracking-widest">Free</span>
      </div>
      <p className="mt-3 text-sm text-on-surface-variant">{GENERAL_PASS.capacity}</p>
      <p className="mt-6 text-sm font-semibold text-primary">Includes:</p>
      <ul className="mt-3 space-y-2">
        {GENERAL_PASS.includes.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm text-on-surface">
            <span className="material-symbols-outlined text-primary-ink text-base mt-0.5" aria-hidden="true">check</span>
            {item}
          </li>
        ))}
      </ul>
      {children}
    </div>
  )
}
