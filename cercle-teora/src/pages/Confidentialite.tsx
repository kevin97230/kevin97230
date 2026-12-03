import { useNavigate } from 'react-router-dom'
import { APP_NAME, CENTRE_NAME, RETENTION_YEARS } from '../config'

/**
 * Politique de confidentialité — BROUILLON à faire relire.
 * Les éléments entre [crochets] sont à compléter par le Centre.
 */
export default function Confidentialite() {
  const nav = useNavigate()
  return (
    <main className="mx-auto max-w-xl px-5 pb-16 pt-6 leading-relaxed">
      <button onClick={() => nav(-1)} className="mb-6 text-sm text-eau-700 dark:text-eau-200">← Retour</button>
      <h1 className="mb-6 text-4xl">Politique de confidentialité</h1>
      <div className="space-y-5 text-[15px]">
        <p><strong>Responsable du traitement :</strong> {CENTRE_NAME}, [adresse], Martinique — contact : [email du Centre].</p>

        <h2 className="pt-2 text-2xl">Ce que nous conservons</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Ton adresse email et ton prénom, pour te donner accès au cercle.</li>
          <li>Ton journal : visible par toi seul·e, jamais par TEORA.</li>
          <li>Tes messages écrits et vocaux de L’Écoute : visibles par toi et par TEORA uniquement.</li>
          <li>Ta pratique (jours pratiqués matin et soir) et tes écoutes : visibles par toi et par TEORA, pour ajuster l’accompagnement.</li>
          <li>Tes témoignages et commentaires dans le cercle, si tu choisis d’en publier.</li>
          <li>Les appareils connectés (2 maximum), pour protéger ton compte et les contenus.</li>
        </ul>

        <h2 className="pt-2 text-2xl">Pourquoi</h2>
        <p>Uniquement pour ton accompagnement au sein du {CENTRE_NAME}. Ces informations peuvent révéler des éléments de ta santé ou de tes convictions : nous les traitons sur la base de ton <strong>consentement explicite</strong>, donné à l’entrée dans {APP_NAME}, que tu peux retirer à tout moment en supprimant ton compte.</p>

        <h2 className="pt-2 text-2xl">Où et comment</h2>
        <p>Les données sont hébergées dans l’Union européenne (Supabase, région [Paris / Francfort]). L’accès est protégé par des règles strictes au niveau de chaque ligne de la base : un membre ne voit que ses propres données. Les audios sont stockés dans un espace privé et ne sont jamais accessibles par un lien permanent. L’application elle-même est servie par [Vercel / Netlify], qui ne stocke aucune donnée personnelle du cercle.</p>
        <p>Aucune donnée n’est vendue ni utilisée à des fins publicitaires. Aucun outil de mesure d’audience n’est utilisé.</p>

        <h2 className="pt-2 text-2xl">Le ciel du jour (facultatif)</h2>
        <p>Si tu choisis le ciel du jour <strong>par ton Mvila</strong>, seul ton signe est enregistré. Si tu choisis <strong>ton thème natal</strong>, ta date, ton heure et ton lieu de naissance sont enregistrés avec ton accord explicite, pour calculer ton thème (sur notre service de calcul hébergé dans l’Union européenne). Seuls toi et {CENTRE_NAME} y avez accès. Les messages sont rédigés avec l’aide de Claude (Anthropic, États-Unis) : seules les positions des astres lui sont transmises, jamais ton nom, ton email ni ta date de naissance. Tu peux effacer ces données à tout moment depuis « Mon ciel ».</p>

        <h2 className="pt-2 text-2xl">Combien de temps</h2>
        <p>Tant que ton compte existe. À la fin de ton accès, ton compte est conservé pour que tu retrouves ton journal ; tu peux le supprimer à tout moment. Si ton accès est terminé depuis plus de {RETENTION_YEARS} ans et que tu ne t’es pas reconnecté·e pendant {RETENTION_YEARS} ans, ton compte et toutes tes données (journal, vocaux, messages) sont supprimés définitivement.</p>

        <h2 className="pt-2 text-2xl">Tes droits</h2>
        <p>Depuis « Mon espace », tu peux <strong>télécharger toutes tes données</strong> et <strong>supprimer ton compte</strong> (suppression définitive du journal, des vocaux et des messages). Tu peux aussi exercer tes droits d’accès, de rectification et d’opposition en écrivant à [email du Centre], et saisir la CNIL (cnil.fr).</p>

        <h2 className="pt-2 text-2xl">Cadre de l’accompagnement</h2>
        <p>L’accompagnement proposé est complémentaire : il ne remplace ni un avis ni un suivi médical. N’arrête jamais un traitement.</p>
        <p className="text-xs opacity-60">Version 2026-12-v1 — document à faire valider avant la mise en ligne.</p>
      </div>
    </main>
  )
}
