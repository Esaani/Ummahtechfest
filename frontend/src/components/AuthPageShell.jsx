import { PUBLIC_URL, isStaffMode } from '../config/appMode'
import { Link } from 'react-router-dom'
import logo from '../assets/logo.png'

/**
 * Shared layout for login, forgot/reset password and invite pages (no site header/footer).
 * Dark forest brand panel beside a white form panel, per the design prototype.
 */
// On the staff site "home" is the public website (another host); there is no public home to link to otherwise.
function BackLink({ className, children }) {
  return isStaffMode ? <a href={PUBLIC_URL} className={className}>{children}</a> : <Link to="/" className={className}>{children}</Link>
}

export default function AuthPageShell({ title, subtitle, children, footer, blurb }) {
  return (
    <div className="bg-background text-on-background min-h-screen flex items-center justify-center p-4 py-8 md:p-6 font-body selection:bg-primary-fixed selection:text-on-primary-fixed">
      <main className="w-full max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr] min-h-[520px] border border-outline-variant/40 bg-white">
          <section className="bg-forest-deep text-white p-8 md:p-10 flex flex-col items-center justify-center text-center relative">
            <img src={logo} alt="Ummah Tech Fest" className="w-20 md:w-32 h-auto object-contain" />
            <p className="mt-6 text-[11px] font-technical font-bold uppercase tracking-[0.18em] text-primary-fixed">
              Ghana 2027
            </p>
            <p className="hidden md:block mt-4 text-sm text-white/80 max-w-xs leading-relaxed">
              {blurb ||
                'Staff sign-in for the Ummah Tech Fest Ghana team.'}
            </p>
            {(!isStaffMode || PUBLIC_URL) && (
              <BackLink
                className="mt-8 inline-flex items-center gap-2 border border-white/40 px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:border-primary-fixed hover:text-primary-fixed transition-colors"
              >
                <span className="material-symbols-outlined text-sm">arrow_back</span>
                Back to home
              </BackLink>
            )}
          </section>

          <section className="bg-white p-6 md:p-10 flex flex-col justify-center">
            <header className="mb-8 text-center md:text-left">
              <h1 className="font-headline text-2xl md:text-3xl font-bold text-primary mb-2">{title}</h1>
              {subtitle && <p className="text-sm text-on-surface-variant leading-relaxed">{subtitle}</p>}
            </header>
            {children}
            {footer && <footer className="mt-10 pt-6 border-t border-outline-variant/30">{footer}</footer>}
          </section>
        </div>
      </main>
    </div>
  )
}
