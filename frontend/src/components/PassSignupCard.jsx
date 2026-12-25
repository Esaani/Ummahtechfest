import { getPassActionLabel, getPassAvailabilityLabel, isPassSignupBlocked } from '../utils/passHelpers'

const TONE_CLASS = {
  muted: 'text-on-surface-variant',
  pending: 'text-secondary-ink font-bold',
  available: 'text-primary-ink font-bold',
}

export default function PassSignupCard({ pass, index = 0, onSelect }) {
  const availability = getPassAvailabilityLabel(pass)
  const actionLabel = getPassActionLabel(pass)
  const dimmed = isPassSignupBlocked(pass)

  return (
    <div
      className={`card-cut bg-white border border-outline-variant/40 p-7 md:p-8 flex flex-col justify-between transition-colors duration-300 group hover:border-primary-fixed ${pass.colSpan || ''}`}
      data-aos="fade-up"
      data-aos-delay={index * 50}
    >
      <div>
        <div className="flex justify-between items-start mb-6">
          <div className="p-3 bg-forest text-primary-fixed">
            <span className="material-symbols-outlined">{pass.icon}</span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span
              className="bg-primary-fixed text-on-primary-fixed label-md px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
            >
              {pass.tag}
            </span>
            <span
              className={`text-[10px] uppercase tracking-widest ${TONE_CLASS[availability.tone] || TONE_CLASS.muted}`}
            >
              {availability.label}
            </span>
          </div>
        </div>
        <h3 className="font-headline text-2xl font-bold mb-3 text-primary">{pass.title}</h3>
        <p className="body-md text-on-surface-variant mb-8">{pass.desc}</p>
        <ul className="space-y-4 mb-10">
          {pass.features.map((feature, idx) => (
            <li key={idx} className="flex items-center gap-3 text-on-surface">
              <span className="material-symbols-outlined text-primary-ink text-sm">check</span>
              <span className="label-md">{feature}</span>
            </li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => onSelect(pass)}
        className={`btn-cutout-corner w-full py-4 label-md font-bold uppercase tracking-widest transition-colors text-center flex items-center justify-center ${
          dimmed
            ? 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
            : pass.outline
              ? 'bg-forest text-white hover:bg-forest-deep'
              : 'bg-primary-fixed text-on-primary-fixed hover:bg-primary-fixed-dim'
        }`}
      >
        {actionLabel}
      </button>
    </div>
  )
}
