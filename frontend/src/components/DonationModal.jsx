import { useEffect } from 'react'
import DonationWidget from './DonationWidget'
import ModalPortal from './ModalPortal'

export default function DonationModal({ isOpen, onClose }) {
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [onClose])

  if (!isOpen) return null

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 md:p-8">
        <div
          className="absolute inset-0 bg-on-surface/40 backdrop-blur-md"
          onClick={onClose}
          aria-hidden="true"
        />
        <section
          className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[2rem] relative shadow-[0_0_80px_rgba(168,224,31,0.15)] border border-primary-ink/20 animate-in fade-in zoom-in duration-500 no-scrollbar"
          role="dialog"
          aria-modal="true"
          aria-labelledby="donation-modal-title"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-on-surface-variant hover:text-primary-ink p-2 z-10 transition-colors"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>

          <div className="p-5 md:p-10">
            <DonationWidget isModal />
          </div>
        </section>
      </div>
    </ModalPortal>
  )
}
