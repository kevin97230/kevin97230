# Plan technique — Tulu-Sonmèy v1 (le noyau)

## 1. Architecture

```
 Téléphone (PWA installée)                       Union européenne (Supabase, Paris)
 ┌──────────────────────────┐   HTTPS + JWT    ┌───────────────────────────────────────┐
 │ React + Vite + Tailwind  │ ───────────────▶ │ Postgres + RLS stricte                │
 │ Service worker :         │                  │  • RPC sécurisées (appareils, pratique,│
 │  coquille seulement,     │                  │    veillée, begin_listen…)            │
 │  jamais d'audio en cache │ ◀── Realtime ─── │ Realtime (fil d'écoute)               │
 │ Media Session API        │                  │ Auth : invitation, lien magique / code│
 └──────────┬───────────────┘                  │ Storage privé : audio/, voice/        │
            │ fichiers statiques               │ Edge Functions :                      │
     Vercel (CDN, aucune donnée)               │  audio-url · invite-member · notify   │
                                               │  export-data · delete-account         │
                                               └───────────────────────────────────────┘
```

**Pourquoi cette pile.** On garde celle du brief. Supabase regroupe Auth, Postgres avec RLS, Storage, Edge Functions et Realtime dans une seule région UE. C’est le plus simple à maintenir pour un petit cercle. Une seule alternative sérieuse a été écartée : un back-end maison (Node + Postgres chez un hébergeur français). Il serait plus souverain, mais il demanderait de réécrire l’authentification, le stockage signé et le temps réel, et coûterait plus cher à maintenir.

## 2. Modèle de sécurité

| Règle du brief | Mise en œuvre |
|---|---|
| Un membre ne voit que ses données | RLS sur **toutes** les tables. Aucune ligne n’est accessible au rôle `anon` |
| Seul le guide voit les fils d’écoute | `ecoute_messages` est lisible si `member_id = auth.uid()` ou si l’utilisateur est le guide |
| Journal privé | `journal_entries` est lisible **uniquement** par son auteur, pas même par le guide |
| Accès fermé à la date de fin | `has_access()` vérifie le statut `active`, le consentement et `access_ends_at >= aujourd’hui` (heure de Martinique). Tous les contenus en dépendent |
| 2 appareils maximum | `register_device()` lie l’appareil au `session_id` du JWT. Au 3e appareil, l’appareil le moins récemment utilisé est retiré **et sa session Auth est révoquée**. `device_ok()` bloque immédiatement en RLS tout jeton encore valide d’un appareil retiré |
| Pas de lien audio permanent | Bucket `audio` privé. La fonction `audio-url` appelle `begin_listen()` (accès + appareil + journal), puis signe un lien valable de 10 à 90 min selon la durée de l’audio. Le lecteur renouvelle le lien si besoin |
| Pas de téléchargement | Aucun contrôle natif, `controlsList="nodownload"`, clic droit et appui long désactivés. Le service worker ne connaît aucune route audio |
| Journal des écoutes | Table `listen_events`, écrite par `begin_listen()` |
| Filigrane (plus tard) | Table `audio_renditions (audio_id, user_id, storage_path)`, déjà lue par `begin_listen()`. Il suffira d’y générer une version par membre |

Des tests SQL ont été joués sur Postgres 16. Ils vérifient :
- l’isolation des journaux et des fils entre membres ;
- le refus d’une auto-promotion en guide ;
- le refus d’une publication directe dans le cercle ;
- l’éviction au 3e appareil ;
- la fermeture des contenus à la date de fin.

## 3. Schéma de la base

| Table | Rôle |
|---|---|
| `profiles` | Un compte : rôle (`guide` / `member`), statut, type d’accès (`cycle_3_mois` / `abonnement` / `offert`), date de fin, tutoiement, consentement |
| `access_periods` | Historique des accès. `source = manuel / stripe` et `external_ref` sont prêts pour Stripe |
| `billing_customers` | Correspondance avec le client Stripe (non utilisée en v1) |
| `device_sessions` | Appareils autorisés (2 au maximum), liés à la session Auth |
| `themes` | Thèmes de la Bibliothèque, dont les repères de la méthode avec leur description |
| `audio_assets` | Fichiers audio (chemin privé, durée) |
| `audio_renditions` | Versions par membre, pour le futur filigrane |
| `contents` | Poésies, méditations, rituels, astuces (texte et audio facultatif) |
| `daily_schedule` | Un jour : poésie du matin, question, rituel du soir |
| `journal_entries` | Réponses privées aux questions du jour |
| `practice_logs` | « J’ai pratiqué » et « J’ai fermé ma journée » (1 par jour et par moment) |
| `playback_progress` | Reprise de lecture par membre et par audio |
| `listen_events` | Journal des écoutes |
| `ecoute_messages` | Fil privé membre ↔ guide (texte ou vocal de 3 min au maximum) |
| `posts`, `post_reactions`, `post_comments` | Le Cercle : publications, témoignages modérés, séances en direct |
| `push_subscriptions` | Abonnements aux notifications Web Push |

Le stockage se fait dans deux espaces :
- `audio/` est privé et réservé au guide en écriture ;
- `voice/{member_id}/` est privé : le membre accède seulement à son dossier, le guide à tout.

## 4. Écrans

**Membre**
- Connexion (email, puis lien ou code)
- Consentement (première fois)
- Matin : poésie, question et journal, « J’ai pratiqué »
- Soir : rituel audio, « J’ai fermé ma journée », la veillée, mode sombre
- Bibliothèque, filtrable par thème et par type, puis le détail d’un contenu avec le lecteur
- La méthode Makuku Matato : les cinq repères et leur description
- L’Écoute : fil privé, texte ou vocal
- Le Cercle : séances, publications, témoignages, réactions, commentaires
- Pratique : calendrier doux
- Mon journal
- Mon espace : prénom, tu ou vous, notifications, appareils, export, suppression
- Accès clos
- Si tu traverses une crise
- Confidentialité

**Guide**
- Accueil : messages à lire, témoignages à modérer, jours programmés, veillée
- Programme : 6 semaines, un jour à la fois
- Contenus : liste et formulaire (texte, thème, envoi d’audio), plus Thèmes et méthode (descriptions des repères)
- Membres : liste, invitation et comptes à supprimer (3 ans), puis la fiche d’un membre (accès, pratique, appareils, écoutes)
- Écoute : fils triés par messages non lus, puis le fil d’un membre (réponse écrite ou vocale)
- Cercle : publier, annoncer une séance, modérer

## 5. Évolutions prévues (hors v1, architecture prête)

| Évolution | Point d’ancrage |
|---|---|
| Paiement Stripe | `access_periods.source = 'stripe'`, `billing_customers`. Un webhook Stripe (Edge Function) mettra à jour `profiles.access_ends_at` |
| Filigrane audio | `audio_renditions` + `begin_listen()` (déjà branché) |
| Défis, parrainage | Nouvelles tables liées à `profiles`, même modèle RLS |
| Écoute assistée par IA | Fonction serveur lisant `ecoute_messages` côté guide uniquement, jamais côté membre |
| Lives intégrés | `posts.kind = 'seance_live'` existe déjà ; seul le lien externe est à remplacer |

## 6. Décisions prises

1. **Termes de marque.** Mwelo Ntangu, Mwelo mu Ntima, Mwelo Laka, Mwelo Mbunzu et Sambila sont des thèmes de la Bibliothèque (`themes.is_method = true`). Ils sont présentés sur la page « La méthode Makuku Matato ». Le guide rédige leur description depuis son espace : aucun sens n’a été inventé.
2. **Nom de l’appli** : Tulu-Sonmèy (`app.config.json`).
3. **Conservation** : 3 ans après la fin de l’accès, sans reconnexion. La fonction `guide_members_to_purge()` liste les comptes concernés. La fonction `purge-member` les supprime après confirmation du guide.
4. **Appareils du guide** : illimités. La limite de 2 s’applique aux membres uniquement.

## 7. Question encore ouverte

- **Domaine** et adresse d’envoi des emails (SMTP).
