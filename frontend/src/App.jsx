import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

import Home from './pages/Home.jsx'
import Schedule from './pages/Schedule.jsx'
import Tickets from './pages/Tickets.jsx'
import EventSignup from './pages/EventSignup.jsx'
import Sponsor from './pages/Sponsor.jsx'
import Speakers from './pages/Speakers.jsx'
import ApplyToSpeak from './pages/ApplyToSpeak.jsx'
import NotFound from './pages/NotFound.jsx'
import DonateVerify from './pages/DonateVerify.jsx'
import Volunteer from './pages/Volunteer.jsx'
import VolunteerApply from './pages/VolunteerApply.jsx'
import VolunteerStatus from './pages/VolunteerStatus.jsx'
import Rsvp from './pages/Rsvp.jsx'
import Archive from './pages/Archive.jsx'
import { CodeOfConduct, Privacy, Terms } from './pages/Legal.jsx'
import GatedPage from './components/GatedPage.jsx'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import ScrollMotion from './components/ScrollMotion.jsx'
import { PAGES } from './config/pages'
import { STAFF_URL, isPublicMode, isStaffMode } from './config/appMode'

// Staff pages are loaded on demand, and left out of the public build entirely
const STAFF_BUILD = import.meta.env.VITE_APP_MODE !== 'public'
const Login = STAFF_BUILD ? lazy(() => import('./pages/Login.jsx')) : null
const ForgotPassword = STAFF_BUILD ? lazy(() => import('./pages/ForgotPassword.jsx')) : null
const ResetPassword = STAFF_BUILD ? lazy(() => import('./pages/ResetPassword.jsx')) : null
const AcceptInvite = STAFF_BUILD ? lazy(() => import('./pages/AcceptInvite.jsx')) : null
const AdminPortal = STAFF_BUILD ? lazy(() => import('./pages/admin/AdminPortal.jsx')) : null

import { useLocation } from 'react-router-dom'

// Account/pass pages that no longer exist for the public
const LEGACY_ACCOUNT_PATHS = [
  '/signup', '/create-account', '/register', '/special-access', '/professional-details', '/verification',
  '/payment', '/payment/verify', '/success', '/registration/confirmation', '/registration/status',
  '/speaker/onboarding', '/accept-participant-invite',
]
const LEGACY_TO_TICKETS = ['/signup', '/create-account', '/register']
const STAFF_PATHS = ['/login', '/forgot-password', '/reset-password', '/accept-invite', '/admin/*']

/** Sends the browser to the staff site, keeping the path and query (e.g. an emailed invite token). */
function ExternalRedirect({ to }) {
  const { pathname, search, hash } = useLocation()
  useEffect(() => {
    if (to) window.location.replace(`${to}${pathname.replace(/\/$/, '') || '/'}${search}${hash}`)
  }, [to, pathname, search, hash])
  return to ? <p className="pt-32 text-center text-on-surface-variant">Redirecting to the staff site…</p> : <Navigate to="/" replace />
}

function AppContent() {
  const location = useLocation()
  const hideNav = isStaffMode || [
    '/login', '/forgot-password', '/reset-password', '/accept-invite', '/accept-participant-invite',
    '/create-account',
  ].includes(location.pathname) || location.pathname.startsWith('/admin')

  return (
    <div className="app-shell relative min-h-screen">
      <div className="relative z-[1]">
        {!hideNav && <Header />}
        {!hideNav && <ScrollMotion />}
        <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
        <Routes>
          {!isStaffMode && (
            <>
              <Route path="/" element={<Home />} />
              <Route path="/schedule" element={<GatedPage path={PAGES.schedule.path}><Schedule /></GatedPage>} />
              <Route path="/ghana-2026" element={<Navigate to="/" replace />} />
              <Route path="/tickets" element={<GatedPage path={PAGES.tickets.path}><Tickets /></GatedPage>} />
              <Route path="/tickets/:slug" element={<GatedPage path={PAGES.tickets.path}><EventSignup /></GatedPage>} />
              <Route path="/sponsor" element={<Sponsor />} />
              <Route path="/archive" element={<GatedPage path={PAGES.archive.path}><Archive /></GatedPage>} />
              <Route path="/code-of-conduct" element={<GatedPage path={PAGES.codeOfConduct.path}><CodeOfConduct /></GatedPage>} />
              <Route path="/privacy" element={<GatedPage path={PAGES.privacy.path}><Privacy /></GatedPage>} />
              <Route path="/terms" element={<GatedPage path={PAGES.terms.path}><Terms /></GatedPage>} />
              <Route path="/speakers" element={<Speakers />} />
              <Route path="/apply-to-speak" element={<Navigate to="/speaker/apply" replace />} />
              <Route path="/speaker/apply" element={<ApplyToSpeak />} />
              <Route path="/donate/verify" element={<DonateVerify />} />
              <Route path="/volunteer" element={<Volunteer />} />
              <Route path="/volunteer/apply" element={<VolunteerApply />} />
              <Route path="/volunteer/status" element={<VolunteerStatus />} />
              <Route path="/rsvp" element={<Rsvp />} />
            </>
          )}

          {!isStaffMode && LEGACY_ACCOUNT_PATHS.map((p) => (
            <Route key={p} path={p} element={<Navigate to={LEGACY_TO_TICKETS.includes(p) ? '/tickets' : '/'} replace />} />
          ))}

          {!isPublicMode && (
            <>
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/accept-invite" element={<AcceptInvite />} />
              <Route path="/admin/*" element={<AdminPortal />} />
            </>
          )}
          {isStaffMode && <Route path="/" element={<Navigate to="/admin" replace />} />}
          {isPublicMode && STAFF_PATHS.map((p) => (
            <Route key={p} path={p} element={<ExternalRedirect to={STAFF_URL} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        {!hideNav && <Footer />}
      </div>
    </div>
  )
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App
