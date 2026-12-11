import GuidePresence from './pages/guide/GuidePresence'
import Accueil from './pages/Accueil'
import { useEffect, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthProvider'
import { isConfigured } from './lib/supabase'
import { isEvening } from './lib/dates'
import { Layout } from './components/Layout'
import { Spinner } from './components/ui'
import Login from './pages/Login'
import Consent from './pages/Consent'
import AccesClos from './pages/AccesClos'
import Matin from './pages/Matin'
import Soir from './pages/Soir'
import Bibliotheque from './pages/Bibliotheque'
import ContentDetail from './pages/ContentDetail'
import Ecoute from './pages/Ecoute'
import Cercle from './pages/Cercle'
import Pratique from './pages/Pratique'
import Meditation from './pages/Meditation'
import EtapePratique from './pages/EtapePratique'
import Phrases from './pages/Phrases'
import PhrasesFiche from './pages/PhrasesFiche'
import PhrasesMeditation from './pages/PhrasesMeditation'
import GuideAccompagnant from './pages/guide/GuideAccompagnant'
import Lexique from './pages/Lexique'
import Moi from './pages/Moi'
import Journal from './pages/Journal'
import Methode from './pages/Methode'
import GuideThemes from './pages/guide/GuideThemes'
import Crise from './pages/Crise'
import Confidentialite from './pages/Confidentialite'
import GuideHome from './pages/guide/GuideHome'
import GuideProgramme from './pages/guide/GuideProgramme'
import GuideContenus from './pages/guide/GuideContenus'
import GuideContenu from './pages/guide/GuideContenu'
import GuideMembres from './pages/guide/GuideMembres'
import GuideMembre from './pages/guide/GuideMembre'
import GuideEcoute from './pages/guide/GuideEcoute'
import GuideEcouteFil from './pages/guide/GuideEcouteFil'
import GuideCercle from './pages/guide/GuideCercle'
import GuideCours from './pages/guide/GuideCours'
import GuideCiel from './pages/guide/GuideCiel'
import Ciel from './pages/Ciel'

/** Mode sombre automatique le soir (18 h – 5 h, heure de l'appareil) */
function useEveningTheme() {
  const { pathname } = useLocation()
  useEffect(() => {
    const apply = () => {
      const dark = isEvening() || pathname.startsWith('/soir')
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c252a' : '#1d4850')
    }
    apply()
    const id = window.setInterval(apply, 60_000)
    return () => window.clearInterval(id)
  }, [pathname])
}

/** Pages accessibles même quand l'accès aux contenus est fermé */
const OPEN_WHEN_CLOSED = ['/acces', '/moi', '/journal', '/pratique', '/crise', '/confidentialite']

function Guard({ children, guide }: { children: ReactNode; guide?: boolean }) {
  const { session, profile, loading, profileError, hasAccess, isGuide, refreshProfile, signOut } = useAuth()
  const { pathname } = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/connexion" replace state={{ from: pathname }} />
  if (!profile) {
    if (!profileError) return <Spinner />
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <h1 className="mb-4 text-3xl">Ton espace ne s’ouvre pas</h1>
        <p className="mb-6">Ton profil n’a pas pu être chargé. Vérifie ta connexion, puis réessaie. Si cela continue, préviens le Centre.</p>
        <div className="flex flex-col gap-3">
          <button className="btn-primary" onClick={() => void refreshProfile()}>Réessayer</button>
          <button className="btn-ghost" onClick={() => void signOut()}>Me déconnecter</button>
        </div>
      </main>
    )
  }
  if (!profile.consent_at) return <Navigate to="/bienvenue" replace />
  if (guide && !isGuide) return <Navigate to="/" replace />
  if (!hasAccess && !OPEN_WHEN_CLOSED.some((p) => pathname.startsWith(p))) return <Navigate to="/acces" replace />
  return <>{children}</>
}


export default function App() {
  useEveningTheme()
  if (!isConfigured) {
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <h1 className="mb-4 text-3xl">Configuration manquante</h1>
        <p>Renseigne VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (voir le README, étape « Installer »).</p>
      </main>
    )
  }
  return (
    <Routes>
      <Route path="/connexion" element={<Login />} />
      <Route path="/bienvenue" element={<Consent />} />
      <Route path="/crise" element={<Crise />} />
      <Route path="/confidentialite" element={<Confidentialite />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route index element={<Accueil />} />
        <Route path="/acces" element={<AccesClos />} />
        <Route path="/matin" element={<Matin />} />
        <Route path="/soir" element={<Soir />} />
        <Route path="/bibliotheque" element={<Bibliotheque />} />
        <Route path="/bibliotheque/:id" element={<ContentDetail />} />
        <Route path="/ecoute" element={<Ecoute />} />
        <Route path="/cercle" element={<Cercle />} />
        <Route path="/pratique" element={<Pratique />} />
        <Route path="/meditation" element={<Meditation />} />
        <Route path="/meditation/etape/:numero" element={<EtapePratique />} />
        <Route path="/phrases" element={<Phrases />} />
        <Route path="/phrases/fiche" element={<PhrasesFiche />} />
        <Route path="/phrases/meditation" element={<PhrasesMeditation />} />
        <Route path="/lexique" element={<Lexique />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/methode" element={<Methode />} />
        <Route path="/moi" element={<Moi />} />
        <Route path="/ciel" element={<Ciel />} />
      </Route>
      <Route element={<Guard guide><Layout guide /></Guard>}>
        <Route path="/guide" element={<GuideHome />} />
        <Route path="/guide/programme" element={<GuideProgramme />} />
        <Route path="/guide/contenus" element={<GuideContenus />} />
        <Route path="/guide/contenus/:id" element={<GuideContenu />} />
        <Route path="/guide/themes" element={<GuideThemes />} />
        <Route path="/guide/ciel" element={<GuideCiel />} />
        <Route path="/guide/membres" element={<GuideMembres />} />
        <Route path="/guide/membres/:id" element={<GuideMembre />} />
        <Route path="/guide/ecoute" element={<GuideEcoute />} />
        <Route path="/guide/ecoute/:memberId" element={<GuideEcouteFil />} />
        <Route path="/guide/cercle" element={<GuideCercle />} />
        <Route path="/guide/cours" element={<GuideCours />} />
        <Route path="/guide/presence" element={<GuidePresence />} />
        <Route path="/guide/accompagnant" element={<GuideAccompagnant />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
