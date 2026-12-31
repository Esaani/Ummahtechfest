import { useEffect } from 'react'
import ModalPortal from './ModalPortal'

// Shows only what staff entered for the session. Nothing is filled in when a field is empty.
export default function SessionModal({ isOpen, onClose, session }) {
  // Close on Escape key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [onClose])

  if (!isOpen || !session) return null

  const { speaker } = session
  const outcomes = session.outcomes || []

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />

        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-modal-title"
          className="card-cut relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white p-6 md:p-10"
        >
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-2 text-on-surface-variant hover:text-primary-ink"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>

          <p className="mb-3 pr-12 text-sm font-bold text-on-surface-variant">
            {[session.time, session.location, session.track].filter(Boolean).join(' · ')}
          </p>
          <h2 id="session-modal-title" className="pr-10 font-headline text-2xl md:text-3xl font-bold text-primary">
            {session.title}
          </h2>

          {session.description && <p className="mt-5 body-md text-on-surface-variant">{session.description}</p>}

          {outcomes.length > 0 && (
            <div className="mt-6">
              <h3 className="section-eyebrow mb-3">What to expect</h3>
              <ul className="space-y-2">
                {outcomes.map((outcome) => (
                  <li key={outcome} className="flex items-start gap-3">
                    <span className="material-symbols-outlined shrink-0 text-primary-ink" aria-hidden="true">check_circle</span>
                    <span className="body-md text-on-surface">{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {speaker?.name && (
            <div className="mt-8 flex items-start gap-4 border-t border-outline-variant pt-6">
              {speaker.image && <img src={speaker.image} alt="" className="h-20 w-20 shrink-0 object-cover" />}
              <div>
                <p className="font-headline text-lg font-bold text-primary">{speaker.name}</p>
                {speaker.role && <p className="text-sm text-on-surface-variant">{speaker.role}</p>}
                {speaker.quote && <p className="mt-2 body-md italic text-on-surface-variant">“{speaker.quote}”</p>}
              </div>
            </div>
          )}
        </section>
      </div>
    </ModalPortal>
  )
}
