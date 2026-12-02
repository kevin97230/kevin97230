# Tests à faire sur iPhone et Android

Coche chaque ligne sur **un iPhone** (Safari, iOS 16.4 ou plus récent) **et** sur **un Android** (Chrome).
Utilise un compte membre de test : `npm run seed` en crée deux.

| | iPhone | Android |
|---|:-:|:-:|
| Appareil / version testés | ……… | ……… |

---

## 1. Installation sur l’écran d’accueil

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 1.1 | Ouvrir le lien de l’appli dans Safari (iPhone) ou Chrome (Android) | La page de connexion s’affiche, en vert d’eau | ☐ | ☐ |
| 1.2 | iPhone : **Partager → Sur l’écran d’accueil**. Android : **⋮ → Installer l’application** | L’icône (cercle ouvert sur fond vert d’eau) apparaît avec le nom « Tulu-Sonmèy » | ☐ | ☐ |
| 1.3 | Ouvrir l’appli depuis l’icône | Elle s’ouvre en plein écran, sans barre d’adresse | ☐ | ☐ |
| 1.4 | Dans l’appli installée : saisir l’email, puis le **code à 6 chiffres** reçu par email | Connexion réussie. Sur iPhone, le lien de l’email s’ouvre dans Safari et non dans l’appli : c’est normal, d’où le code | ☐ | ☐ |
| 1.5 | Première connexion | L’écran de consentement s’affiche (2 cases à cocher), puis le Matin | ☐ | ☐ |
| 1.6 | Fermer complètement l’appli, puis la rouvrir | Toujours connecté·e | ☐ | ☐ |
| 1.7 | Passer en mode avion et rouvrir l’appli | L’appli s’ouvre, sans contenu ; **aucun audio** n’est disponible hors ligne | ☐ | ☐ |

## 2. Lecture audio écran verrouillé

Prends un audio **long** (environ 50 minutes) dans la Bibliothèque ou le rituel du soir.

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 2.1 | Toucher ▶ | La lecture démarre en moins de 3 secondes | ☐ | ☐ |
| 2.2 | Verrouiller l’écran | Le son **continue** | ☐ | ☐ |
| 2.3 | Regarder l’écran verrouillé ou le centre de contrôle | Titre, icône et boutons lecture/pause, ±15 s visibles et fonctionnels | ☐ | ☐ |
| 2.4 | Laisser jouer **plus de 30 minutes** écran verrouillé | Aucune coupure (le lien sécurisé dure jusqu’à 1 h 30 et se renouvelle seul) | ☐ | ☐ |
| 2.5 | Mettre en pause à 12 min, quitter l’appli, revenir plus tard sur le même audio | « Reprendre à 12:00 » s’affiche et la lecture repart à cet endroit | ☐ | ☐ |
| 2.6 | Reprise sur l’**autre** appareil du même compte | Même position retrouvée | ☐ | ☐ |
| 2.7 | Appui long ou clic droit sur le lecteur | Aucun menu « Télécharger » ou « Enregistrer l’audio » | ☐ | ☐ |
| 2.8 | Couper le réseau 20 s pendant la lecture, puis le remettre | La lecture reprend au même endroit (ou après un nouvel appui sur ▶) | ☐ | ☐ |
| 2.9 | Guide → fiche du membre → **Écoutes récentes** | L’écoute apparaît avec la date et l’heure | ☐ | ☐ |

## 3. Enregistrement d’un vocal (L’Écoute)

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 3.1 | Écoute → **Vocal** → **Enregistrer un vocal** | Le téléphone demande l’accès au micro | ☐ | ☐ |
| 3.2 | Refuser l’accès au micro | Message clair expliquant comment l’autoriser dans les réglages | ☐ | ☐ |
| 3.3 | Autoriser l’accès, parler 20 s, puis **Arrêter** | Le vocal peut être réécouté avant l’envoi | ☐ | ☐ |
| 3.4 | **Envoyer le vocal** | Il apparaît dans le fil avec sa durée | ☐ | ☐ |
| 3.5 | Enregistrer sans s’arrêter | L’enregistrement s’arrête **seul à 3:00** | ☐ | ☐ |
| 3.6 | Côté guide : écouter le vocal reçu (y compris un vocal iPhone écouté sur Android, et l’inverse) | Il se lit correctement | ☐ | ☐ |
| 3.7 | Le guide répond par un vocal | Le membre reçoit une **notification** (si activée), puis peut écouter la réponse | ☐ | ☐ |
| 3.8 | Lien « Si tu traverses une crise » en haut de L’Écoute | La page des numéros s’ouvre ; toucher un numéro lance l’appel | ☐ | ☐ |

## 4. Limite de deux appareils

Il faut 3 appareils ou navigateurs, notés A, B et C (par exemple iPhone, Android et un ordinateur).

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 4.1 | Se connecter avec le même compte sur A, puis sur B | Les deux fonctionnent. **Mon espace → Mes appareils** liste A et B | ☐ | ☐ |
| 4.2 | Se connecter sur C | C fonctionne | ☐ | ☐ |
| 4.3 | Revenir sur **A**, l’appareil le plus anciennement utilisé (le remettre au premier plan) | A est déconnecté avec le message « Ton compte a été ouvert sur un autre appareil… » | ☐ | ☐ |
| 4.4 | Pendant ce temps, sur A, tenter de lancer un audio avant la déconnexion | Refusé : aucun contenu n’est servi à A | ☐ | ☐ |
| 4.5 | Guide → fiche du membre → Appareils | 2 appareils au maximum (B et C) | ☐ | ☐ |
| 4.6 | Le guide touche « déconnecter » sur l’appareil B | B est déconnecté à sa prochaine ouverture | ☐ | ☐ |

## 5. Soir, veillée, mode sombre

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 5.1 | Ouvrir l’appli après 18 h | Elle s’ouvre directement sur **Soir**, en mode sombre | ☐ | ☐ |
| 5.2 | Toucher « J’ai fermé ma journée » avec 2 comptes différents | « 2 membres du cercle ont fermé leur journée ce soir » s’affiche, **sans aucun nom** | ☐ | ☐ |
| 5.3 | Ouvrir **Pratique** | Des points doux, matin (doré) et soir (vert d’eau). Aucun compteur, aucune série | ☐ | ☐ |

## 6. Accès et RGPD

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 6.1 | Guide : régler la fin d’accès d’un membre à hier | Le membre voit le message de clôture bienveillant ; son journal et sa pratique restent accessibles | ☐ | ☐ |
| 6.2 | Mon espace → **Télécharger mes données** | Un fichier JSON est téléchargé (journal, messages, pratique…) | ☐ | ☐ |
| 6.3 | Mon espace → **Supprimer mon compte** → saisir SUPPRIMER | Compte supprimé ; la connexion n’est plus possible ; les vocaux sont effacés | ☐ | ☐ |
| 6.4 | Mon espace → **Vouvoiement** | Les textes passent au « vous » | ☐ | ☐ |

---

Note toute anomalie avec le modèle du téléphone, la version du système et une capture d’écran.

## 7. Méthode et conservation

| # | Action | Résultat attendu | iPhone | Android |
|---|---|---|:-:|:-:|
| 7.1 | Bibliothèque → « Découvrir la méthode Makuku Matato » | Les 5 repères s’affichent, écrits exactement : Mwelo Ntangu, Mwelo mu Ntima, Mwelo Laka, Mwelo Mbunzu, Sambila | ☐ | ☐ |
| 7.2 | Guide : rédiger la description d’un repère | Elle apparaît sur la page de la méthode | ☐ | ☐ |
| 7.3 | Toucher « Écouter et lire dans la Bibliothèque » sous un repère | La Bibliothèque s’ouvre filtrée sur ce thème | ☐ | ☐ |
