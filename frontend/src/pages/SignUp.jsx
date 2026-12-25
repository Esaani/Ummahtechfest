import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PassComingSoonModal from '../components/PassComingSoonModal.jsx'
import PassSignupCard from '../components/PassSignupCard.jsx'
import { registrationsApi } from '../api/client'
import { PASSES, SIGNUP_PASS_ORDER, getPassRegistrationPath } from '../config/passes'
import { useAuth } from '../context/AuthContext'
import { useRegistration } from '../context/RegistrationContext'
import { isPassSignupBlocked, mapPassFromConfig, mapPassTypeFromApi } from '../utils/passHelpers'

export default function SignUp() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { setSelectedPass } = useRegistration()
  const [comingSoonPass, setComingSoonPass] = useState(null)
  const [passes, setPasses] = useState([])
  const [loadingPasses, setLoadingPasses] = useState(true)

  useEffect(() => {
    registrationsApi
      .passTypes()
      .then((res) => {
        if (res.data?.length) setPasses((res.data || []).map(mapPassTypeFromApi))
      })
      .catch(() =>
        setPasses(
          SIGNUP_PASS_ORDER.map((id) => mapPassFromConfig(PASSES[id])).filter(Boolean),
        ),
      )
      .finally(() => setLoadingPasses(false))
  }, [])

  const handlePassSelect = (pass) => {
    if (isPassSignupBlocked(pass)) {
      setComingSoonPass(pass)
      return
    }
    setSelectedPass(pass.id)
    if (isAuthenticated) {
      if (pass.flow === 'open') {
        navigate(`/professional-details?pass=${pass.id}`)
        return
      }
      if (pass.flow === 'approval') {
        navigate(`/special-access?pass=${pass.id}`)
        return
      }
    }
    const path = getPassRegistrationPath(pass)
    if (path) navigate(path)
  }

  return (
    <div className="min-h-screen bg-background text-on-background selection:bg-primary-fixed selection:text-on-primary-fixed font-body pb-24">
      <PassComingSoonModal pass={comingSoonPass} onClose={() => setComingSoonPass(null)} />

      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-14 md:pb-20">
        <div className="max-w-3xl mx-auto px-margin-mobile text-center">
          <span className="section-eyebrow inline-block border border-primary-fixed/60 px-4 py-1.5 !text-primary-fixed">
            Passes · Ghana 2027
          </span>
          <h1 className="mt-6 font-headline font-bold text-4xl md:text-6xl leading-tight">
            Choose your <span className="text-primary-fixed">pass</span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-white/80 max-w-2xl mx-auto">
            Each card shows what you can do right now: register, apply for approval, volunteer, or join the
            waitlist when tickets are not on sale yet.
          </p>
        </div>
      </section>

      <main className="pt-14 md:pt-20 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto">

        {loadingPasses ? (
          <p className="text-center body-md text-on-surface-variant py-16">Loading passes…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {passes.map((pass, i) => (
              <PassSignupCard key={pass.id} pass={pass} index={i} onSelect={handlePassSelect} />
            ))}
          </div>
        )}

      </main>
    </div>
  )
}
