# Tulu-Sonmèy — Centre TEORA

L’appli privée du Centre TEORA : **le matin j’ouvre, le soir je ferme.**
C’est une web-app installable sur l’écran d’accueil du téléphone, sans passer par l’App Store, et accessible uniquement sur invitation.

> Le nom de l’appli, **Tulu-Sonmèy**, est défini à un seul endroit : le fichier `app.config.json`.
>
> Dans l’appli, l’administration s’appelle **TEORA** (« Espace TEORA »). Dans la base et dans ce mode d’emploi, ce rôle porte son nom technique : **guide**. Donner le rôle `guide` à un compte, c’est lui ouvrir l’Espace TEORA.

Ce guide est écrit pour une personne qui n’est pas développeuse. Suis les étapes dans l’ordre. Compte environ 1 h 30 la première fois.

---

## Sommaire

1. [Ce qu’il te faut](#1-ce-quil-te-faut)
2. [Créer la base de données (Supabase, en Europe)](#2-créer-la-base-de-données-supabase-en-europe)
3. [Brancher l’envoi des emails](#3-brancher-lenvoi-des-emails)
4. [Installer l’appli sur ton ordinateur](#4-installer-lappli-sur-ton-ordinateur)
5. [Mettre l’appli en ligne (Vercel)](#5-mettre-lappli-en-ligne-vercel)
6. [Activer les notifications](#6-activer-les-notifications)
7. [Au quotidien : inviter un membre](#7-au-quotidien--inviter-un-membre)
8. [Au quotidien : publier la poésie du jour](#8-au-quotidien--publier-la-poésie-du-jour)
9. [Avant l’ouverture : la check-list](#9-avant-louverture--la-check-list)
10. [Comment c’est construit (pour un·e développeur·se)](#10-comment-cest-construit)

---

## 1. Ce qu’il te faut

- Un ordinateur (Mac ou Windows).
- Un compte **GitHub**, où le code est déjà rangé.
- Un compte gratuit sur **[supabase.com](https://supabase.com)** pour la base de données, la connexion et les audios.
- Un compte gratuit sur **[vercel.com](https://vercel.com)** pour mettre l’appli en ligne.
- Un compte d’envoi d’emails : **[Brevo](https://www.brevo.com)** (entreprise française) ou **[Resend](https://resend.com)**.
- **Node.js** version 20 ou plus, à télécharger sur [nodejs.org](https://nodejs.org) (bouton « LTS »).

## 2. Créer la base de données (Supabase, en Europe)

1. Sur supabase.com, clique sur **New project**.
   - Nom : `cercle-teora`.
   - **Region : `West EU (Paris)`.** C’est important : les données sensibles restent dans l’Union européenne.
   - Choisis un mot de passe de base de données et garde-le précieusement.
2. Installe l’outil Supabase. Dans un terminal, ouvert dans le dossier `cercle-teora` (voir l’étape 4) :
   ```bash
   npx supabase login
   npx supabase link --project-ref TON_ID_DE_PROJET
   npx supabase db push
   ```
   `TON_ID_DE_PROJET` se trouve dans l’adresse de ton projet : `https://supabase.com/dashboard/project/XXXXXXXX`.
   La commande `db push` crée toutes les tables, les règles de sécurité et les espaces de stockage privés.
3. Déploie les fonctions serveur (lien audio sécurisé, invitations, notifications, export et suppression de compte) :
   ```bash
   npx supabase functions deploy audio-url
   npx supabase functions deploy invite-member
   npx supabase functions deploy notify
   npx supabase functions deploy export-data
   npx supabase functions deploy delete-account
   npx supabase functions deploy purge-member
   ```
4. Dans le tableau de bord Supabase, va dans **Authentication** :
   - **Sign In / Providers → Email** :
     - décoche **« Allow new users to sign up »** (le cercle fonctionne uniquement sur invitation) ;
     - **Email OTP Length = 6** ;
     - **Email OTP Expiration = 3600**.
   - **URL Configuration** :
     - **Site URL** = l’adresse de ton appli en ligne (par exemple `https://cercle-teora.vercel.app`) ;
     - ajoute la même adresse dans **Redirect URLs**.
   - **Emails → Templates** : colle le contenu de `supabase/templates/invite.html` dans le modèle **Invite user**, puis celui de `supabase/templates/magic_link.html` dans **Magic Link**. Ces modèles contiennent le **code à 6 chiffres**, indispensable sur iPhone quand l’appli est installée sur l’écran d’accueil.
5. Dans **Project Settings → Storage**, règle l’**Upload file size limit** au moins à **100 Mo**.
   Pour un audio de 50 minutes, exporte-le en MP3 mono 96 kbit/s : il pèsera environ 35 Mo.

## 3. Brancher l’envoi des emails

Le service d’email intégré à Supabase n’envoie qu’aux membres de l’équipe Supabase, et seulement quelques emails par heure. Il faut donc brancher un vrai service.

1. Crée un compte **Brevo** (ou Resend), puis valide ton nom de domaine, par exemple `centreteora.fr`.
2. Récupère les identifiants **SMTP** : serveur, port, identifiant et mot de passe.
3. Dans Supabase, va dans **Project Settings → Authentication → SMTP Settings → Enable Custom SMTP** et colle-les.
   Expéditeur conseillé : `Centre TEORA <cercle@ton-domaine.fr>`.

## 4. Installer l’appli sur ton ordinateur

```bash
git clone https://github.com/kevin97230/kevin97230.git
cd kevin97230/cercle-teora
npm install
cp .env.example .env
```

Ouvre ensuite le fichier `.env` et remplis-le avec les valeurs de **Supabase → Project Settings → API** :

| Ligne | Où la trouver |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | clé `anon` / `public` |
| `SUPABASE_SERVICE_ROLE_KEY` | clé `service_role` (⚠️ secrète : ne la partage jamais, elle sert uniquement aux scripts) |
| `GUIDE_EMAIL` | ton adresse email de guide |
| `MEMBRE1_EMAIL`, `MEMBRE2_EMAIL` | deux adresses de test que tu peux consulter |

Charge ensuite les **données de démonstration** : 2 poésies, 1 rituel du soir avec un son d’ambiance, 14 jours programmés, ton compte de guide et 2 membres de test.

```bash
npm run seed
```

Puis lance l’appli :

```bash
npm run dev
```

Elle s’ouvre sur http://localhost:5173.

Pour te connecter sans attendre l’email, lance `npm run lien-connexion -- ton@email.fr` : la commande affiche un lien et un code.

## 5. Mettre l’appli en ligne (Vercel)

1. Sur vercel.com, clique sur **Add New → Project**, puis importe le dépôt GitHub.
2. **Root Directory** : `cercle-teora`. Vercel détecte Vite tout seul.
3. Dans **Environment Variables**, ajoute uniquement :
   - `VITE_SUPABASE_URL` ;
   - `VITE_SUPABASE_ANON_KEY` ;
   - `VITE_VAPID_PUBLIC_KEY` (voir l’étape 6).
   N’ajoute jamais la clé `service_role` ici.
4. Clique sur **Deploy**. Tu obtiens une adresse en `https://…vercel.app`, que tu peux remplacer plus tard par ton propre domaine.
5. Reporte cette adresse dans Supabase : **Site URL** et **Redirect URLs** (étape 2.4).
Vercel ne sert que les fichiers de l’appli. Toutes les données restent chez Supabase, en Europe.

## 6. Activer les notifications

Les notifications préviennent par exemple quand le guide a répondu.

1. Génère une paire de clés :
   ```bash
   npm run cles-push
   ```
2. Copie la **Public Key** dans `VITE_VAPID_PUBLIC_KEY`, dans Vercel et dans ton `.env`.
3. Enregistre les deux clés côté serveur :
   ```bash
   npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:contact@ton-domaine.fr
   ```
4. Redéploie sur Vercel avec **Deployments → ⋯ → Redeploy**.

Sur iPhone, les notifications ne fonctionnent qu’une fois l’appli **ajoutée à l’écran d’accueil** (iOS 16.4 ou plus récent). Chaque membre les active dans **Mon espace → Notifications**.

## 7. Au quotidien : inviter un membre

1. Ouvre l’appli avec ton compte de guide, puis touche **Espace du guide**.
2. Va dans **Membres → Inviter un membre**.
3. Renseigne l’email et le prénom, puis choisis le type d’accès :
   - cycle de 3 mois (la date de fin se remplit toute seule) ;
   - abonnement ;
   - offert.
4. Touche **Envoyer l’invitation**. La personne reçoit un email de bienvenue. À sa première connexion, elle donne son consentement (RGPD et mention médicale) et entre dans le cercle.

Dans la fiche d’un membre, tu peux aussi :
- changer son statut ou sa date de fin d’accès ;
- voir son calendrier de pratique et ses écoutes ;
- déconnecter l’un de ses appareils ;
- ouvrir son fil d’écoute.

À la date de fin, l’accès aux contenus se ferme tout seul et un message de clôture bienveillant s’affiche. Le compte, le journal et la pratique du membre sont conservés.

## 8. Au quotidien : publier la poésie du jour

**Étape 1 : écrire la poésie (une seule fois)**
1. Va dans **Espace du guide → Contenus → Nouveau contenu**.
2. Type : *Poésie*. Donne un titre et colle le texte.
3. Si tu le souhaites, ajoute un audio (ta voix qui lit le poème) et choisis un thème.
4. Touche **Enregistrer**.

**Étape 2 : la programmer**
1. Va dans **Espace du guide → Programme**. Six semaines s’affichent.
2. Touche un jour, puis choisis :
   - la **poésie du matin** ;
   - la **question du jour** ;
   - le **rituel du soir**.
3. Touche **Enregistrer ce jour**.

Le jour venu, à minuit (heure de Martinique), les membres trouvent la poésie dans l’onglet **Matin**. Les jours futurs restent invisibles pour eux. L’accueil du guide affiche combien de jours sont prêts sur les 14 prochains.

Pour un **rituel du soir** ou une **méditation**, procède de la même façon avec le type *Rituel du soir* ou *Méditation*, et ajoute le fichier audio.

### Présenter la méthode Makuku Matatu

Les trois repères (Mpanzu, Nsaku, Nzinga) sont déjà créés comme thèmes de la Bibliothèque.

1. Va dans **Espace du guide → Contenus → Thèmes et méthode Makuku Matatu**.
2. Pour chaque repère, rédige une courte description, puis touche **Enregistrer**.

Les membres la lisent sur la page **La méthode Makuku Matatu**, accessible depuis la Bibliothèque et depuis Mon espace. Chaque repère y ouvre ses contenus dans la Bibliothèque. Quand tu crées un contenu, choisis le repère dans le champ **Thème**.

### Conservation des données (3 ans)

Les données d’un membre sont conservées 3 ans si son accès est terminé depuis plus de 3 ans **et** s’il ne s’est pas reconnecté pendant ce temps. Ensuite, elles sont supprimées définitivement.

Les comptes concernés apparaissent en haut de **Espace du guide → Membres**, dans un encadré « À supprimer ». Le bouton **Supprimer** efface le compte, le journal, les vocaux et les messages. Rien n’est supprimé sans ta confirmation.

## 8 bis. Les cours Ki-Tuni

Tes cours Ki-Tuni viennent de ton dépôt **privé** ki-ntuni (`connaissances/cours-texte/` et `connaissances/config/correspondances.json`). Ils sont copiés **dans la base Supabase uniquement**, jamais dans ce dépôt, qui est public.

- **Les consulter** : espace guide → Accueil → **Chercher dans les cours Ki-Tuni**. Accents et traits d’union sont facultatifs. Toi seul·e vois ces textes, les membres n’y ont pas accès.
- **Diapositives scannées** (« Cours 5 » à « Cours 13 ») : leur texte a été reconnu automatiquement et contient des erreurs. Vérifie toujours sur le PDF avant de citer.
- **Après une mise à jour des cours dans ki-ntuni** : relancer l’import (technique, à demander à Claude) :
  `node scripts/import-kituni.mjs <chemin vers ki-ntuni/connaissances> <dossier hors de ce dépôt>`, puis exécuter les fichiers SQL produits dans l’ordre. L’import remplace les cours existants, sans doublon.

## 8 ter. Le ciel du jour (horoscope Ki-Tuni)

Chaque membre choisit dans **Mon espace → Mon ciel du jour** :
- **par son Mvila** : il choisit son signe, aucune donnée personnelle ;
- **par son thème natal** : date, heure (ou « heure inconnue ») et lieu de naissance, avec son accord. Il peut tout effacer à tout moment.

Le message du jour apparaît sur la page **Matin** (le message personnel en priorité, sinon celui de son Mvila).

**Côté TEORA** : espace TEORA → **Ciel du jour**. Bouton « Préparer ce jour » : calcul des positions (moteur KI-NTUNI), puis rédaction par Claude à partir **uniquement** des extraits de tes cours, avec les sources citées. Tu relis, corriges, publies. Dans les réglages : préparation automatique chaque soir, publication sans relecture, exemples de ton style et consignes.

### Mise en service (une seule fois)

1. **Base** : exécuter `supabase/migrations/20261204000001_ciel_du_jour.sql` dans le SQL Editor.
2. **Secrets des fonctions** (Supabase → Edge Functions → Secrets) :
   | Nom | Valeur |
   |---|---|
   | `CALC_URL` | adresse du service `ki-ntuni-calc` sur Render (ex. `https://ki-ntuni-calc.onrender.com`) |
   | `CALC_KEY` | la variable `SERVICE_KEY` de ce service (Render → Environment) |
   | `ANTHROPIC_API_KEY` | ta clé API Claude (console.anthropic.com), quand tu l’auras |
   | `CRON_SECRET` | une longue phrase au hasard, pour la tâche du soir |
3. **Déployer les fonctions** : `npx supabase functions deploy ciel-natal ciel-du-jour export-data --project-ref mqcmgfpwnlyvnyxbytva`.
4. **Préparation automatique chaque soir** (facultatif, 21 h en Martinique = 01 h UTC) : activer les extensions `pg_cron` et `pg_net`, puis :
   ```sql
   select cron.schedule('ciel-du-jour', '0 1 * * *', $$
     select net.http_post(
       url := 'https://mqcmgfpwnlyvnyxbytva.supabase.co/functions/v1/ciel-du-jour',
       headers := jsonb_build_object('Content-Type','application/json','x-cron-secret','<MÊME VALEUR QUE CRON_SECRET>'),
       body := '{}'::jsonb, timeout_milliseconds := 150000)
   $$);
   ```
   Puis cocher « Préparer automatiquement chaque soir » dans les réglages. Sans clé Claude, la préparation s’arrête avec le message « La clé de l’API Claude n’est pas encore enregistrée » : rien n’est publié.

Le service de calcul gratuit de Render s’endort : le premier calcul peut prendre une minute.

### Parcours de méditation : rappels

Chaque méditation peut porter un numéro d’étape (fiche du contenu → « Parcours de méditation »). Le membre commence quand il le décide ; l’écoute complète valide le jour ; après 7 jours, l’étape suivante s’ouvre le lendemain. Un jour manqué : le membre est prévenu et choisit de recommencer l’étape ou de poursuivre.

Rappels sur le téléphone (membres qui ont activé les notifications) : déployer `rappel-meditation`, puis deux tâches (8 h et 20 h en Martinique = 12 h et 00 h UTC) :
```sql
select cron.schedule('rappel-meditation-matin', '0 12 * * *', $$
  select net.http_post(
    url := 'https://mqcmgfpwnlyvnyxbytva.supabase.co/functions/v1/rappel-meditation',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret','<MÊME VALEUR QUE CRON_SECRET>'),
    body := '{"moment":"matin"}'::jsonb, timeout_milliseconds := 60000)
$$);
-- idem 'rappel-meditation-soir', '0 0 * * *', body '{"moment":"soir"}'
```

## 9. Avant l’ouverture : la check-list

- [ ] **Vérifier les numéros d’urgence** (15, 112, 3114) depuis la Martinique, puis passer `verified: true` dans `src/config.ts`.
- [ ] Compléter la **politique de confidentialité** : les passages entre [crochets] dans `src/pages/Confidentialite.tsx`. La faire relire.
- [ ] Rédiger la description des trois repères de la méthode (voir plus haut).
- [ ] Vérifier que la région Supabase est bien **Paris (eu-west-3)**.
- [ ] Désactiver les inscriptions libres dans Supabase (étape 2.4).
- [ ] Brancher le SMTP (étape 3) et envoyer une invitation test.
- [ ] Dérouler les tests sur téléphone : voir [`docs/TESTS-MOBILE.md`](docs/TESTS-MOBILE.md).
- [ ] Supprimer les comptes et contenus de démonstration.

## 10. Comment c’est construit

| Brique | Choix | Pourquoi |
|---|---|---|
| Interface | React 18 + Vite + TypeScript + Tailwind | Léger, rapide sur mobile |
| PWA | vite-plugin-pwa (service worker personnalisé `src/sw.ts`) | Installable ; met en cache **uniquement** la coquille de l’appli, jamais les audios |
| Données | Supabase Postgres (Paris) + **RLS stricte** | Un membre ne voit que ses données ; le guide ne lit pas les journaux |
| Connexion | Supabase Auth, lien magique ou code à 6 chiffres, sans mot de passe | Sur invitation uniquement |
| Audios | Stockage privé + fonction `audio-url` (lien signé à durée courte) | Aucun lien permanent ; chaque écoute est journalisée |
| Vocaux | Stockage privé `voice/{membre}/…`, 3 min max | Seuls le membre et le guide y accèdent |
| Notifications | Web Push (fonction `notify`) | Réponse du guide, témoignage à modérer, publication |
| Hébergement | Vercel (fichiers statiques) | Aucune donnée personnelle hébergée hors UE |

Arborescence :

```
cercle-teora/
├── app.config.json          ← nom de l'appli, Tulu-Sonmèy (un seul endroit)
├── src/
│   ├── config.ts            ← fuseau, termes de marque, numéros d'urgence
│   ├── i18n/fr.ts           ← tous les textes (tutoiement / vouvoiement)
│   ├── sw.ts                ← service worker (pas de cache audio)
│   ├── auth/                ← session, appareils (2 max), accès
│   ├── components/          ← lecteur audio protégé, enregistreur vocal…
│   └── pages/               ← écrans membres + pages/guide/
├── supabase/
│   ├── migrations/          ← schéma, RLS, stockage
│   ├── functions/           ← audio-url, invite-member, notify, export-data, delete-account, purge-member
│   └── templates/           ← emails (invitation, code)
├── scripts/                 ← seed (démo), lien-connexion
└── docs/                    ← plan technique, tests mobiles
```

Le plan technique complet (schéma, sécurité, évolutions prévues) se trouve dans [`docs/PLAN.md`](docs/PLAN.md).
