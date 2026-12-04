import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { currentSubscription, enablePush, pushSupported } from '../lib/push'
import { isIOS, isStandalone } from '../lib/device'

const CLE = 'teora-bandeau-notif-plus-tard'
const DELAI_JOURS = 3

function masqueJusqua(): number {
  try { return Number(localStorage.getItem(CLE) ?? 0) } catch { return 0 }
}

/**
 * Bandeau d'accueil pour les membres qui n'ont pas encore activé les notifications.
 * « Plus tard » le masque quelques jours ; il revient tant qu'elles ne sont pas activées.
 */
export function BandeauNotifications() {
  const { profile, tu, isGuide } = useAuth()
  const v = (a: string, b: string) => (tu ? a : b)
  const [actif, setActif] = useState<boolean | null>(null)
  const [cache, setCache] = useState(() => masqueJusqua() > Date.now())
  const [busy, setBusy] = useState(false)
  const [refus, setRefus] = useState(false)
  const iosAInstaller = isIOS() && !isStandalone()

  useEffect(() => {
    if (iosAInstaller) { setActif(false); return }
    currentSubscription().then((s) => setActif(Boolean(s))).catch(() => setActif(false))
  }, [iosAInstaller])

  if (!profile || isGuide || cache || actif !== false) return null
  if (!iosAInstaller && !pushSupported()) return null

  const plusTard = () => {
    try { localStorage.setItem(CLE, String(Date.now() + DELAI_JOURS * 86400_000)) } catch { /* rien */ }
    setCache(true)
  }
  const activer = async () => {
    setBusy(true)
    const ok = await enablePush(profile.id)
    setBusy(false)
    if (ok) setActif(true)
    else setRefus(true)
  }

  return (
    <section className="rounded-3xl border border-or-500/60 bg-or-100/60 p-5 text-eau-900 dark:bg-nuit-800 dark:text-or-100">
      <p className="font-poesie text-2xl">🔔 {v('Active les notifications', 'Activez les notifications')}</p>
      <p className="mt-2 text-sm leading-relaxed">
        Pour recevoir le rappel de {v('ta', 'votre')} méditation du jour, les réponses de TEORA dans L’Écoute et les mots partagés avec le cercle.
      </p>
      {iosAInstaller ? (
        <p className="mt-3 text-sm leading-relaxed">
          Sur iPhone, {v('ajoute', 'ajoutez')} d’abord l’appli à l’écran d’accueil : dans Safari, {v('touche', 'touchez')} le bouton Partager (le carré avec une flèche vers le haut),
          {' '}puis « Sur l’écran d’accueil ». {v('Ouvre', 'Ouvrez')} ensuite l’appli depuis son icône : ce bandeau {v('te', 'vous')} proposera d’activer les notifications.
        </p>
      ) : refus ? (
        <p className="mt-3 text-sm leading-relaxed">
          Les notifications sont bloquées pour cette appli. {v('Autorise-les', 'Autorisez-les')} dans les réglages du téléphone (Notifications), puis {v('reviens', 'revenez')} ici.
        </p>
      ) : null}
      <div className="mt-4 flex gap-2">
        {!iosAInstaller && !refus && <button className="btn-primary flex-1" disabled={busy} onClick={activer}>Activer</button>}
        <button className="btn-soft flex-1" onClick={plusTard}>Plus tard</button>
      </div>
    </section>
  )
}
