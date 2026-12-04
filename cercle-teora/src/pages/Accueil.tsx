import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { useToday } from '../lib/daily'
import { formatDay, isEvening } from '../lib/dates'
import { PHASES, phaseDuJour } from '../lib/lune'
import { BRAND } from '../config'
import { Logo } from '../components/Logo'
import { CielCard } from '../components/CielDuJour'
import { ParcoursCard } from '../components/ParcoursCard'
import { BandeauNotifications } from '../components/BandeauNotifications'
import { useParcours } from '../lib/parcours'

/** Accueil : le rituel du jour, puis tout ce que contient l'appli, en un coup d'œil */
export default function Accueil() {
  const { profile, tu, session } = useAuth()
  const parcours = useParcours(session?.user.id)
  const { day, done } = useToday()
  const v = (a: string, b: string) => (tu ? a : b)
  const soir = isEvening()
  const lune = phaseDuJour(day)
  const prenom = profile?.display_name ? `, ${profile.display_name}` : ''

  return (
    <main className="mx-auto w-full max-w-xl space-y-6 px-5 pb-32 pt-4">
      {/* En-tête */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-eau-700 to-eau-900 p-6 text-or-100 shadow-lg">
        <Logo className="pointer-events-none absolute -right-8 -top-4 h-40 w-auto opacity-15" />
        <p className="text-xs uppercase tracking-[.18em] text-or-300">{formatDay(day)}</p>
        <h1 className="mt-1 text-4xl text-white">{soir ? 'Bonsoir' : 'Bonjour'}{prenom}</h1>
        <p className="mt-3 text-sm text-or-200">
          <span className="mr-1">{PHASES[lune.id].symbole}</span>{PHASES[lune.id].nom}{lune.heure ? ` à ${lune.heure}` : ''}
        </p>
      </section>

      <BandeauNotifications />

      {/* Le parcours de méditation : but premier de l'appli */}
      <ParcoursCard parcours={parcours} sansRappels />

      {/* Rituel du jour */}
      <section>
        <p className="eyebrow mb-3">{v('Ton rituel du jour', 'Votre rituel du jour')}</p>
        <div className="grid grid-cols-2 gap-3">
          <Rituel to="/matin" icone="☀︎" titre="Le matin" texte="Poème, question, intention" fait={done.matin} actif={!soir} />
          <Rituel to="/soir" icone="☾" titre="Le soir" texte="Fermer la journée" fait={done.soir} actif={soir} />
        </div>
      </section>

      <CielCard />

      {/* Tout l'espace */}
      <section>
        <p className="eyebrow mb-3">{v('Ton espace', 'Votre espace')}</p>
        <div className="grid grid-cols-2 gap-3">
          <Tuile to="/meditation" icone="❂" titre="Méditation" texte="Le parcours, étape par étape" />
          <Tuile to="/ciel" icone="✦" titre="Mon ciel" texte="Thème natal, ciel du jour, Mvila" />
          <Tuile to="/lexique" icone="☉" titre="Lexique" texte="Les astres et les Mvila, kikongo – français" />
          <Tuile to="/pratique" icone="◐" titre="Pratique" texte="Calendrier et phases de la Lune" />
          <Tuile to="/journal" icone="✎" titre="Journal" texte={v('Tes réponses, pour toi seul·e', 'Vos réponses, pour vous seul·e')} />
          <Tuile to="/methode" icone="△" titre={BRAND.methode} texte={`${BRAND.mpanzu}, ${BRAND.nsaku}, ${BRAND.nzinga}`} />
          <Tuile to="/bibliotheque" icone="❦" titre="Bibliothèque" texte="Méditations, poésies, rituels" />
          <Tuile to="/cercle" icone="○" titre="Le cercle" texte="Témoignages et partages" />
          <Tuile to="/ecoute" icone="◌" titre="L’Écoute" texte="Écrire à TEORA" />
          <Tuile to="/moi" icone="◍" titre="Mon espace" texte="Profil, notifications, données" />
        </div>
      </section>

      <p className="text-center text-xs opacity-60">
        <Link to="/crise" className="underline">{v('Si tu traverses une crise', 'Si vous traversez une crise')}</Link>
      </p>
    </main>
  )
}

function Rituel({ to, icone, titre, texte, fait, actif }: { to: string; icone: string; titre: string; texte: string; fait: boolean; actif: boolean }) {
  return (
    <Link to={to} className={`card flex flex-col gap-1 !p-4 transition active:scale-[.98] ${actif ? 'ring-2 ring-or-500/70' : ''}`}>
      <span className="text-3xl leading-none text-or-600 dark:text-or-400">{icone}</span>
      <span className="mt-1 font-poesie text-2xl">{titre}</span>
      <span className="text-xs opacity-70">{texte}</span>
      <span className={`mt-2 self-start rounded-full px-2 py-0.5 text-[11px] ${fait ? 'bg-eau-100 text-eau-800 dark:bg-nuit-800 dark:text-eau-100' : 'bg-or-100 text-or-800'}`}>
        {fait ? '✓ Vécu' : actif ? 'Maintenant' : 'À vivre'}
      </span>
    </Link>
  )
}

function Tuile({ to, icone, titre, texte }: { to: string; icone: ReactNode; titre: string; texte: string }) {
  return (
    <Link to={to} className="card flex items-start gap-3 !p-4 transition active:scale-[.98]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-or-500/50 text-lg text-or-600 dark:text-or-400">{icone}</span>
      <span className="min-w-0">
        <span className="block font-poesie text-lg leading-tight">{titre}</span>
        <span className="block text-[11px] leading-snug opacity-65">{texte}</span>
      </span>
    </Link>
  )
}
