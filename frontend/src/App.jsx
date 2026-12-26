import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

import Home from './pages/Home.jsx'
import Schedule from './pages/Schedule.jsx'
import Ghana2026 from './pages/Ghana2026.jsx'
import Tickets from './pages/Tickets.jsx'
import Sponsor from './pages/Sponsor.jsx'
import Speakers from './pages/Speakers.jsx'
import ApplyToSpeak from './pages/ApplyToSpeak.jsx'
import AcceptParticipantInvite from './pages/AcceptParticipantInvite.jsx'
import Accommodation from './pages/Accommodation.jsx'
import VisaSupport from './pages/VisaSupport.jsx'
import SignUp from './pages/SignUp.jsx'
import CreateAccount from './pages/CreateAccount.jsx'
import Login from './pages/Login.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import AcceptInvite from './pages/AcceptInvite.jsx'
import NotFound from './pages/NotFound.jsx'
import SpecialAccess from './pages/SpecialAccess.jsx'
import ProfessionalDetails from './pages/ProfessionalDetails.jsx'
import Verification from './pages/Verification.jsx'
import Payment from './pages/Payment.jsx'
import PaymentVerify from './pages/PaymentVerify.jsx'
import DonateVerify from './pages/DonateVerify.jsx'
import Success from './pages/Success.jsx'
import RegistrationConfirmation from './pages/RegistrationConfirmation.jsx'
import RegistrationStatus from './pages/RegistrationStatus.jsx'
import Volunteer from './pages/Volunteer.jsx'
import VolunteerApply from './pages/VolunteerApply.jsx'
import VolunteerPortal from './pages/VolunteerPortal.jsx'
import VolunteerStatus from './pages/VolunteerStatus.jsx'
import AdminPortal from './pages/admin/AdminPortal.jsx'
import GatedPage from './components/GatedPage.jsx'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import { PAGES } from './config/pages'
import { APP_MODE, STAFF_URL, isPublicMode, isStaffMode } from './config/appMode'

import { useLocation } from 'react-router-dom'

// Account/pass pages that no longer exist for the public
const LEGACY_ACCOUNT_PATHS = [
  '/signup', '/create-account', '/register', '/special-access', '/professional-details', '/verification',
  '/payment', '/payment/verify', '/success', '/registration/confirmation', '/registration/status',
  '/speaker/onboarding', '/accept-participant-invite',
]
// Staff pages: old bookmarks and already-sent invite/reset emails land on the public host first
const STAFF_PATHS = ['/login', '/forgot-password', '/reset-password', '/accept-invite', '/volunteer/portal', '/admin/*']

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
  ].includes(location.pathname) || location.pathname.startsWith('/admin') || location.pathname.startsWith('/volunteer/portal')

  return (
    <div className="app-shell relative min-h-screen">
      <div className="relative z-[1]">
        {!hideNav && <Header />}
        <Routes>
          {!isStaffMode && (
            <>
              <Route path="/" element={<Home />} />
              <Route path="/schedule" element={<GatedPage path={PAGES.schedule.path}><Schedule /></GatedPage>} />
              <Route path="/ghana-2026" element={<GatedPage path={PAGES.ghana2026.path}><Ghana2026 /></GatedPage>} />
              <Route path="/tickets" element={<GatedPage path={PAGES.tickets.path}><Tickets /></GatedPage>} />
              <Route path="/sponsor" element={<Sponsor />} />
              <Route path="/speakers" element={<Speakers />} />
              <Route path="/apply-to-speak" element={<Navigate to="/speaker/apply" replace />} />
              <Route path="/speaker/apply" element={<ApplyToSpeak />} />
              <Route path="/accommodation" element={<Accommodation />} />
              <Route path="/visa-support" element={<VisaSupport />} />
              <Route path="/donate/verify" element={<DonateVerify />} />
              <Route path="/volunteer" element={<Volunteer />} />
              <Route path="/volunteer/apply" element={<VolunteerApply />} />
              <Route path="/volunteer/status" element={<VolunteerStatus />} />
            </>
          )}

          {/* Legacy account + paid-pass flow: only in the single-site ("all") build. Public visitors register by email instead. */}
          {isPublicMode && LEGACY_ACCOUNT_PATHS.map((p) => (
            <Route key={p} path={p} element={<Navigate to="/" replace />} />
          ))}
          {APP_MODE === 'all' && (
            <>
              <Route path="/register" element={<Navigate to="/create-account" replace />} />
              <Route path="/speaker/onboarding" element={<Navigate to="/speaker/apply" replace />} />
              <Route path="/accept-participant-invite" element={<AcceptParticipantInvite />} />
              <Route path="/signup" element={<GatedPage path={PAGES.signup.path}><SignUp /></GatedPage>} />
              <Route path="/create-account" element={<CreateAccount />} />
              <Route path="/special-access" element={<SpecialAccess />} />
              <Route path="/professional-details" element={<ProfessionalDetails />} />
              <Route path="/verification" element={<Verification />} />
              <Route path="/payment" element={<Payment />} />
              <Route path="/payment/verify" element={<PaymentVerify />} />
              <Route path="/success" element={<Success />} />
              <Route path="/registration/confirmation" element={<RegistrationConfirmation />} />
              <Route path="/registration/status" element={<RegistrationStatus />} />
            </>
          )}

          {/* Staff: lives on its own URL; the public build forwards old links there */}
          {!isPublicMode && (
            <>
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/accept-invite" element={<AcceptInvite />} />
              <Route path="/volunteer/portal" element={<VolunteerPortal />} />
              <Route path="/admin/*" element={<AdminPortal />} />
            </>
          )}
          {isStaffMode && <Route path="/" element={<Navigate to="/admin" replace />} />}
          {isPublicMode && STAFF_PATHS.map((p) => (
            <Route key={p} path={p} element={<ExternalRedirect to={STAFF_URL} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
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
