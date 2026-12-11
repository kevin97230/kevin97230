import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { APP_NAME, CENTRE_NAME, RETENTION_YEARS } from '../config'

const CONTACT = 'infocentreteora@gmail.com'
const ADRESSE = 'Sainte-Marie, Martinique'
const MAJ = '11 décembre 2026'

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="pt-2 text-2xl">{titre}</h2>
      {children}
    </section>
  )
}

/** Politique de confidentialité (RGPD) */
export default function Confidentialite() {
  const nav = useNavigate()
  const mail = <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>
  return (
    <main className="mx-auto max-w-xl px-5 pb-16 pt-6 leading-relaxed">
      <button onClick={() => nav(-1)} className="mb-6 text-sm text-eau-700 dark:text-eau-200">← Retour</button>
      <h1 className="mb-2 text-4xl">Politique de confidentialité</h1>
      <p className="mb-6 text-sm opacity-60">Dernière mise à jour : {MAJ}</p>

      <div className="space-y-6 text-[15px]">
        <p>{APP_NAME} est un espace d’accompagnement privé, sur invitation. Ce que tu y confies est intime : nous en prenons soin. Cette page t’explique, simplement, quelles données nous utilisons, pourquoi, qui peut les voir, combien de temps nous les gardons et quels sont tes droits, conformément au Règlement général sur la protection des données (RGPD) et à la loi Informatique et Libertés.</p>

        <div className="card space-y-1 text-sm">
          <p className="eyebrow mb-1">L’essentiel</p>
          <p>• Tes données ne sont <strong>jamais vendues</strong>, ni louées, ni utilisées pour de la publicité.</p>
          <p>• <strong>Aucun traceur</strong> publicitaire ni outil de mesure d’audience.</p>
          <p>• Ton <strong>journal</strong> n’est lisible que par toi, pas même par TEORA.</p>
          <p>• Tu peux <strong>tout télécharger</strong> et <strong>tout supprimer</strong> toi-même, à tout moment.</p>
        </div>

        <Section titre="1. Qui est responsable de tes données">
          <p><strong>{CENTRE_NAME}</strong>, {ADRESSE}. Contact pour toute question sur tes données : {mail}.</p>
        </Section>

        <Section titre="2. Les données que nous utilisons">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Ton compte</strong> : adresse email, prénom ou nom affiché, forme d’adresse (tu/vous), dates de début et de fin de ton accès, date de ton consentement.</li>
            <li><strong>Ton journal</strong> : tes réponses aux questions du matin et du soir. Visible par toi seul·e.</li>
            <li><strong>L’Écoute</strong> : tes messages écrits et vocaux, échangés avec TEORA uniquement.</li>
            <li><strong>Ta pratique</strong> : les jours où tu as pratiqué, les audios écoutés.</li>
            <li><strong>Ta présence</strong> : si tu es dans l’application en ce moment, et le temps que tu y passes chaque jour (compté seulement quand elle est ouverte à l’écran).</li>
            <li><strong>Ton parcours de méditation</strong> : l’étape où tu en es, les jours où ta méditation a été faite (écoute jusqu’au bout), et tes choix après un jour manqué.</li>
            <li><strong>Tes phrases de méditation</strong> (semaine 2, facultatif) : l’émotion choisie, ses états d’esprit et tes cinq phrases, une fois ta fiche enregistrée. Visible par toi seul·e, pas même par TEORA. Avant cela, les phrases que tu as gardées restent seulement sur ton téléphone, pour que rien ne se perde. La conversation avec l’accompagnant n’est <strong>jamais enregistrée</strong> : elle disparaît quand tu quittes l’écran.</li>
            <li><strong>Le cercle</strong> : les témoignages et commentaires que tu choisis de publier.</li>
            <li><strong>Tes appareils</strong> : deux au maximum, avec un nom (« téléphone », « ordinateur ») et la date de dernière utilisation, pour protéger ton compte.</li>
            <li><strong>Les notifications</strong> (si tu les acceptes) : une adresse technique d’envoi fournie par ton navigateur.</li>
            <li><strong>Le ciel du jour</strong> (facultatif) : ton Mvila ; ou, si tu choisis le thème natal, ta date, ton heure et ton lieu de naissance, ton thème calculé et tes messages personnels.</li>
            <li><strong>Des journaux techniques</strong> (adresse IP, date, type d’appareil), conservés brièvement par nos hébergeurs pour la sécurité et le bon fonctionnement.</li>
          </ul>
          <p>Nous ne collectons rien d’autre : pas de géolocalisation, pas de contacts, pas de photos, pas d’accès au micro en dehors de l’enregistrement d’un vocal que tu lances toi-même.</p>
        </Section>

        <Section titre="3. Pourquoi, et sur quelle base">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Te donner accès au cercle et t’accompagner</strong> (compte, contenus, pratique, Écoute, présence) : exécution du service que tu as rejoint.</li>
            <li><strong>Les informations intimes</strong> que tu partages (journal, messages, vocaux, témoignages) peuvent révéler des éléments de ta santé, de ta vie intérieure ou de tes convictions. Nous ne les traitons qu’avec ton <strong>consentement explicite</strong>, donné à ton entrée dans {APP_NAME}.</li>
            <li><strong>Le ciel du jour natal</strong> : ton consentement explicite, demandé au moment où tu saisis tes données de naissance.</li>
            <li><strong>La sécurité</strong> (appareils, journaux techniques) : notre intérêt légitime à protéger ton compte et les contenus du cercle.</li>
          </ul>
          <p>Tu peux retirer ton consentement à tout moment : effacer tes données de naissance depuis « Mon ciel », ou supprimer ton compte depuis « Mon espace ». Ce retrait ne remet pas en cause ce qui a été fait avant.</p>
          <p>Aucune décision automatisée ayant un effet juridique sur toi n’est prise à partir de tes données.</p>
        </Section>

        <Section titre="4. Qui peut voir tes données">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Toi</strong> : toutes tes données.</li>
            <li><strong>TEORA</strong> (l’accompagnant du {CENTRE_NAME}) : ton compte, ta pratique, ton parcours de méditation, ta présence et ton temps de connexion, tes messages de L’Écoute, tes témoignages, et ton thème si tu as choisi le ciel natal. <strong>Jamais ton journal.</strong></li>
            <li><strong>Les autres membres</strong> : uniquement ce que tu publies toi-même dans le cercle, avec le nom que tu as choisi.</li>
          </ul>
          <p>Nous ne transmettons tes données à personne d’autre, sauf obligation légale (demande d’une autorité judiciaire, par exemple).</p>
        </Section>

        <Section titre="5. Nos prestataires techniques">
          <p>Pour faire fonctionner {APP_NAME}, nous faisons appel à des prestataires qui agissent uniquement selon nos instructions et sont tenus à la confidentialité :</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Supabase</strong> — base de données, fichiers audio et connexion. Données hébergées <strong>en France (Paris)</strong>.</li>
            <li><strong>Vercel</strong> (États-Unis) — sert les pages de l’application. Ne stocke pas les données du cercle ; voit seulement les journaux techniques de connexion.</li>
            <li><strong>Render</strong> — calcul des thèmes astrologiques, hébergé <strong>en Allemagne (Francfort)</strong>. Reçoit date, heure et lieu de naissance le temps du calcul, sans nom ni email, et ne les enregistre pas.</li>
            <li><strong>Anthropic</strong> (États-Unis) — l’assistant Claude aide à rédiger les messages du ciel du jour. Pour cela, il ne reçoit <strong>que des positions d’astres</strong> : jamais ton nom, ton email ni ta date de naissance. Seule exception, si tu l’utilises : pendant la semaine 2, l’accompagnant « Mes phrases de méditation » reçoit les messages que tu lui écris, sans ton nom ni ton email, pour t’aider à formuler tes phrases. Ces échanges ne servent pas à entraîner ses modèles.</li>
            <li><strong>Google</strong> (Gmail) — envoi des emails d’invitation et des liens de connexion. Reçoit ton adresse email.</li>
            <li><strong>Les services de notification</strong> de ton navigateur (Google, Apple ou Mozilla) — acheminent les rappels si tu les as acceptés ; leur contenu est chiffré.</li>
          </ul>
          <p>Lorsque des données sont traitées hors de l’Union européenne, elles sont encadrées par les garanties prévues par le RGPD (clauses contractuelles types de la Commission européenne ou cadre de protection des données UE–États-Unis), et réduites au strict nécessaire.</p>
        </Section>

        <Section titre="6. Combien de temps nous les gardons">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Tant que ton compte existe.</strong> À la fin de ton accès, ton compte est conservé pour que tu puisses retrouver ton journal ; tu peux le supprimer à tout moment.</li>
            <li><strong>Après {RETENTION_YEARS} ans</strong> sans accès actif et sans connexion, ton compte et toutes tes données sont supprimés définitivement.</li>
            <li><strong>Données de naissance et thème</strong> : jusqu’à ce que tu les effaces, ou jusqu’à la suppression de ton compte.</li>
            <li><strong>Temps de connexion</strong> : un an, puis effacé automatiquement.</li>
            <li><strong>Journaux techniques</strong> : quelques jours à quelques semaines, selon nos hébergeurs.</li>
          </ul>
          <p>Quand tu supprimes ton compte, tout est effacé de notre base. Les copies de sauvegarde de nos hébergeurs disparaissent ensuite automatiquement, au plus tard sous quelques semaines.</p>
        </Section>

        <Section titre="7. Comment nous les protégeons">
          <ul className="list-disc space-y-1 pl-5">
            <li>Accès sur invitation uniquement, connexion par lien personnel envoyé par email (pas de mot de passe à voler).</li>
            <li>Connexions chiffrées (HTTPS) et protections du navigateur contre l’injection de code.</li>
            <li>Règles d’accès appliquées par la base elle-même, ligne par ligne : chacun ne voit que ce qui le concerne.</li>
            <li>Fichiers audio et vocaux privés, accessibles seulement par des liens temporaires.</li>
            <li>Deux appareils au maximum par compte ; TEORA peut en retirer un à ta demande.</li>
          </ul>
          <p>Aucun système n’est infaillible. En cas d’incident touchant tes données, nous le signalerons à la CNIL dans les 72 heures et te préviendrons si le risque est élevé.</p>
        </Section>

        <Section titre="8. Cookies et stockage sur ton appareil">
          <p>{APP_NAME} n’utilise <strong>aucun cookie publicitaire ni de mesure d’audience</strong>. Seules des informations strictement nécessaires sont enregistrées sur ton appareil : ta session de connexion, un identifiant d’appareil et les fichiers qui permettent à l’application de s’ouvrir rapidement, même hors connexion. Elles ne nécessitent pas de consentement et ne servent jamais à te suivre.</p>
        </Section>

        <Section titre="9. Tes droits">
          <p>Tu disposes à tout moment des droits suivants :</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Accès et portabilité</strong> : « Mon espace » → télécharger toutes mes données (fichier lisible et réutilisable).</li>
            <li><strong>Effacement</strong> : « Mon espace » → supprimer mon compte (définitif), ou « Mon ciel » → effacer mes données de naissance.</li>
            <li><strong>Rectification</strong> de tes informations.</li>
            <li><strong>Opposition</strong> et <strong>limitation</strong> d’un traitement.</li>
            <li><strong>Retrait de ton consentement</strong>, à tout moment.</li>
            <li><strong>Directives</strong> sur le sort de tes données après ton décès.</li>
          </ul>
          <p>Pour tout ce qui ne se fait pas directement dans l’application, écris à {mail}. Nous te répondrons dans un délai d’un mois maximum. Si tu estimes que tes droits ne sont pas respectés, tu peux saisir la <strong>CNIL</strong> (cnil.fr, 3 place de Fontenoy, 75007 Paris).</p>
        </Section>

        <Section titre="10. Âge">
          <p>{APP_NAME} s’adresse aux adultes. Nous n’invitons pas de mineurs et ne collectons pas sciemment leurs données ; si cela arrivait, écris-nous et nous les supprimerons.</p>
        </Section>

        <Section titre="11. Cadre de l’accompagnement">
          <p>L’accompagnement proposé, y compris le ciel du jour, est complémentaire et inspirant : il ne remplace ni un avis ni un suivi médical ou psychologique. N’arrête jamais un traitement.</p>
        </Section>

        <Section titre="12. Modifications">
          <p>Cette politique peut évoluer. En cas de changement important, nous te prévenons dans l’application avant qu’il s’applique. La date de dernière mise à jour figure en haut de cette page.</p>
        </Section>
      </div>
    </main>
  )
}
