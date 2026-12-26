import { Link } from 'react-router-dom'

export default function Success() {
  return (
    <div className="bg-background text-on-background font-body px-6 pt-28 pb-16">
      <main className="max-w-3xl mx-auto">
        <div className="card-cut bg-white border border-outline-variant/40 p-8 md:p-12 text-center">

          {/* Success Icon */}
          <div className="mb-10 inline-flex items-center justify-center w-24 h-24 rounded-sm bg-primary-fixed/20 border-2 border-primary-ink relative">
            <span className="material-symbols-outlined text-primary-ink text-5xl">verified</span>
            <div className="absolute inset-0 rounded-sm animate-ping bg-primary-fixed/20"></div>
          </div>

          {/* Content */}
          <h1 className="headline-md text-primary mb-6 leading-tight">
            You're One Step Closer <br />
            <span className="text-primary-ink">to the Stage.</span>
          </h1>
          
          <p className="body-lg text-on-surface-variant mb-10 max-w-xl mx-auto leading-relaxed">
            Your application for the Ummah Tech Fest Ghana has been successfully received. We're excited to review your submission and explore how your expertise can inspire our community.
          </p>

          {/* Email Confirmation Status */}
          <div className="glass-card bg-surface-bright/5 p-6 rounded-sm border border-outline-variant/30 flex flex-col md:flex-row items-center gap-6 mb-12 max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-sm bg-secondary/10 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-secondary-ink">mail</span>
            </div>
            <div className="text-left">
              <p className="label-md font-bold text-on-surface uppercase tracking-widest">Confirmation Sent</p>
              <p className="body-md text-on-surface-variant text-sm">A confirmation email has been sent to your registered address with your application ID.</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <Link 
              to="/" 
              className="w-full md:w-auto bg-primary-fixed text-on-primary-fixed btn-cutout-corner px-10 py-4 label-md font-bold hover:bg-primary-fixed-dim transition-colors uppercase tracking-widest"
            >
              Back to Home
            </Link>
            <Link 
              to="/schedule" 
              className="w-full md:w-auto border-2 border-primary text-primary px-10 py-4 label-md font-bold hover:bg-primary hover:text-white transition-colors uppercase tracking-widest"
            >
              View Schedule
            </Link>
          </div>
        </div>

        <p className="mt-12 text-center label-md text-on-surface-variant/70 uppercase tracking-[0.3em]">
          Innovating with Ihsaan &bull; Ghana 2027
        </p>
      </main>
    </div>
  )
}
