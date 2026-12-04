/**
 * Tous les textes de l'interface, en un seul endroit.
 * Une entrée est soit un texte simple, soit { tu, vous } quand
 * la formulation dépend du tutoiement (réglage dans « Mon espace »).
 */
type Entry = string | { tu: string; vous: string }

export const fr = {
  // Navigation
  'nav.accueil': 'Accueil',
  'nav.meditation': 'Méditer',
  'nav.ciel': 'Mon ciel',
  'nav.matin': 'Matin',
  'nav.soir': 'Soir',
  'nav.bibliotheque': 'Bibliothèque',
  'nav.ecoute': 'Écoute',
  'nav.cercle': 'Cercle',
  'nav.pratique': 'Pratique',
  'nav.moi': 'Mon espace',
  'nav.guide': 'Espace TEORA',

  // Connexion
  'login.title': 'Bienvenue dans le cercle',
  'login.intro': {
    tu: 'Entre l’adresse email avec laquelle tu as été invité·e. Tu recevras un lien et un code.',
    vous: 'Entrez l’adresse email avec laquelle vous avez été invité·e. Vous recevrez un lien et un code.',
  },
  'login.email': 'Adresse email',
  'login.send': 'Recevoir mon code',
  'login.sent': {
    tu: 'Un email vient de partir. Clique sur le lien, ou saisis ici le code à 6 chiffres.',
    vous: 'Un email vient de partir. Cliquez sur le lien, ou saisissez ici le code à 6 chiffres.',
  },
  'login.code': 'Code reçu par email',
  'login.verify': 'Entrer',
  'login.other': 'Utiliser une autre adresse',
  'login.invite_only': {
    tu: 'Le cercle est accessible uniquement sur invitation. Si tu n’as pas reçu d’invitation, rapproche-toi du Centre TEORA.',
    vous: 'Le cercle est accessible uniquement sur invitation. Si vous n’avez pas reçu d’invitation, rapprochez-vous du Centre TEORA.',
  },
  'login.unknown': 'Cette adresse ne fait pas encore partie du cercle.',
  'login.bad_code': { tu: 'Ce code ne fonctionne pas ou a expiré. Demande un nouveau code.', vous: 'Ce code ne fonctionne pas ou a expiré. Demandez un nouveau code.' },

  // Consentement
  'consent.title': 'Avant d’entrer',
  'consent.intro': {
    tu: 'Ce que tu confies ici (journal, vocaux, échanges) est sensible. Nous le protégeons avec soin.',
    vous: 'Ce que vous confiez ici (journal, vocaux, échanges) est sensible. Nous le protégeons avec soin.',
  },
  'consent.data': {
    tu: 'J’accepte que mes données (journal, messages, vocaux, pratique) soient conservées de façon sécurisée dans l’Union européenne pour mon accompagnement. J’ai lu la politique de confidentialité.',
    vous: 'J’accepte que mes données (journal, messages, vocaux, pratique) soient conservées de façon sécurisée dans l’Union européenne pour mon accompagnement. J’ai lu la politique de confidentialité.',
  },
  'consent.medical': 'J’ai compris que cet accompagnement est complémentaire : il ne remplace ni un avis ni un suivi médical, et je n’arrête jamais un traitement.',
  'consent.name': {
    tu: 'Comment veux-tu qu’on t’appelle ?',
    vous: 'Comment souhaitez-vous qu’on vous appelle ?',
  },
  'consent.submit': 'J’entre dans le cercle',

  // Mention médicale
  'medical.short': {
    tu: 'Accompagnement complémentaire : il ne remplace ni un avis ni un suivi médical. N’arrête jamais un traitement.',
    vous: 'Accompagnement complémentaire : il ne remplace ni un avis ni un suivi médical. N’arrêtez jamais un traitement.',
  },

  // Matin
  'matin.hello': { tu: 'Belle journée à toi', vous: 'Belle journée à vous' },
  'matin.poem': 'La poésie du jour',
  'matin.question': 'La question du jour',
  'matin.journal_hint': {
    tu: 'Ta réponse reste dans ton journal. Toi seul·e peux la lire.',
    vous: 'Votre réponse reste dans votre journal. Vous seul·e pouvez la lire.',
  },
  'matin.journal_placeholder': { tu: 'Écris librement…', vous: 'Écrivez librement…' },
  'matin.save': 'Garder dans mon journal',
  'matin.saved': { tu: 'Gardé dans ton journal', vous: 'Gardé dans votre journal' },
  'matin.practiced': 'J’ai pratiqué',
  'matin.practiced_done': 'Pratique du matin accueillie 🌿',
  'matin.empty': { tu: 'TEORA prépare la poésie du jour. Reviens un peu plus tard.', vous: 'TEORA prépare la poésie du jour. Revenez un peu plus tard.' },
  'matin.journal_link': 'Mon journal',

  // Soir
  'soir.hello': { tu: 'Bonsoir, il est temps de te poser', vous: 'Bonsoir, il est temps de vous poser' },
  'soir.ritual': 'Le rituel du soir',
  'soir.steps': 'Fermer la journée · fermer les portes · s’endormir',
  'soir.closed': 'J’ai fermé ma journée',
  'soir.closed_done': { tu: 'Ta journée est fermée. Dors en paix.', vous: 'Votre journée est fermée. Dormez en paix.' },
  'soir.empty': 'Le rituel du soir n’est pas encore programmé pour aujourd’hui.',

  // Bibliothèque
  'biblio.title': 'Bibliothèque',
  'biblio.all': 'Tout',
  'biblio.empty': 'La bibliothèque se remplit doucement.',
  'kind.poesie': 'Poésie',
  'kind.meditation': 'Méditation',
  'kind.rituel': 'Rituel',
  'kind.astuce': 'Astuce',

  // Lecteur
  'player.play': 'Écouter',
  'player.pause': 'Pause',
  'player.resume': 'Reprendre à',
  'player.back15': 'Reculer de 15 secondes',
  'player.fwd15': 'Avancer de 15 secondes',
  'player.error': { tu: 'L’audio n’a pas pu être chargé. Vérifie ta connexion.', vous: 'L’audio n’a pas pu être chargé. Vérifiez votre connexion.' },
  'player.streaming': 'Écoute en ligne uniquement',

  // Écoute
  'ecoute.title': 'L’Écoute',
  'ecoute.notice': {
    tu: 'TEORA ne répond pas en temps réel. Ton message sera lu avec attention et tu recevras une réponse, écrite ou vocale.',
    vous: 'TEORA ne répond pas en temps réel. Votre message sera lu avec attention et vous recevrez une réponse, écrite ou vocale.',
  },
  'ecoute.crisis': { tu: 'Si tu traverses une crise, clique ici', vous: 'Si vous traversez une crise, cliquez ici' },
  'ecoute.placeholder': { tu: 'Écris à TEORA…', vous: 'Écrivez à TEORA…' },
  'ecoute.send': 'Envoyer',
  'ecoute.record': 'Enregistrer un vocal',
  'ecoute.stop': 'Arrêter',
  'ecoute.send_voice': 'Envoyer le vocal',
  'ecoute.cancel': 'Annuler',
  'ecoute.max': 'Trois minutes maximum',
  'ecoute.mic_denied': {
    tu: 'Le micro n’est pas autorisé. Autorise-le dans les réglages de ton téléphone.',
    vous: 'Le micro n’est pas autorisé. Autorisez-le dans les réglages de votre téléphone.',
  },
  'ecoute.empty': {
    tu: 'C’est ici que tu peux déposer ce que tu vis. Par écrit ou de vive voix.',
    vous: 'C’est ici que vous pouvez déposer ce que vous vivez. Par écrit ou de vive voix.',
  },
  'ecoute.you': 'Toi',
  'ecoute.guide': 'TEORA',

  // Cercle
  'cercle.title': 'Le Cercle',
  'cercle.share': 'Partager un témoignage',
  'cercle.share_hint': {
    tu: 'Ton témoignage sera lu par TEORA avant d’être partagé au cercle.',
    vous: 'Votre témoignage sera lu par TEORA avant d’être partagé au cercle.',
  },
  'cercle.pending': 'En attente de lecture par TEORA',
  'cercle.comment': 'Commenter',
  'cercle.comment_placeholder': 'Un mot doux…',
  'cercle.live': 'Séance en direct',
  'cercle.join': 'Rejoindre la séance',
  'cercle.empty': 'Le cercle est encore calme.',
  'cercle.testimony': 'Témoignage',

  // Pratique
  'pratique.title': 'Ma pratique',
  'pratique.intro': 'Chaque jour pratiqué est une graine. Les jours sans pratique font aussi partie du chemin.',
  'pratique.morning': 'Matin',
  'pratique.evening': 'Soir',

  // Mon espace
  'moi.title': 'Mon espace',
  'moi.name': 'Mon prénom',
  'moi.address': 'Façon de m’adresser la parole',
  'moi.tu': 'Tutoiement',
  'moi.vous': 'Vouvoiement',
  'moi.notifications': 'Notifications',
  'moi.notif_on': 'Recevoir les notifications : rappel de méditation, réponses de TEORA, mots du cercle',
  'moi.notif_ios': { tu: 'Sur iPhone, ajoute d’abord l’appli à l’écran d’accueil pour activer les notifications.', vous: 'Sur iPhone, ajoutez d’abord l’appli à l’écran d’accueil pour activer les notifications.' },
  'moi.devices': 'Mes appareils (2 maximum)',
  'moi.this_device': 'cet appareil',
  'moi.access': 'Mon accès',
  'moi.export': 'Télécharger mes données',
  'moi.delete': 'Supprimer mon compte',
  'moi.delete_confirm': {
    tu: 'Ton compte, ton journal, tes vocaux et tes messages seront supprimés définitivement. Écris SUPPRIMER pour confirmer.',
    vous: 'Votre compte, votre journal, vos vocaux et vos messages seront supprimés définitivement. Écrivez SUPPRIMER pour confirmer.',
  },
  'moi.logout': 'Me déconnecter',
  'moi.journal': 'Mon journal',
  'moi.privacy': 'Confidentialité',
  'moi.crisis': { tu: 'Si tu traverses une crise', vous: 'Si vous traversez une crise' },

  // Accès clos
  'clos.title': { tu: 'Ton cycle s’est refermé', vous: 'Votre cycle s’est refermé' },
  'clos.body': {
    tu: 'Merci pour le chemin parcouru ensemble. Ton accès aux contenus est maintenant fermé, mais ton compte est conservé : ton journal et ta pratique t’attendent. Pour poursuivre l’accompagnement, rapproche-toi du Centre TEORA.',
    vous: 'Merci pour le chemin parcouru ensemble. Votre accès aux contenus est maintenant fermé, mais votre compte est conservé : votre journal et votre pratique vous attendent. Pour poursuivre l’accompagnement, rapprochez-vous du Centre TEORA.',
  },
  'clos.paused': {
    tu: 'Ton accès est en pause pour le moment. Rapproche-toi du Centre TEORA si tu as une question.',
    vous: 'Votre accès est en pause pour le moment. Rapprochez-vous du Centre TEORA si vous avez une question.',
  },

  // Appareil déconnecté
  'device.evicted': {
    tu: 'Ton compte a été ouvert sur un autre appareil. Pour protéger ton espace, nous t’avons déconnecté·e ici (2 appareils maximum).',
    vous: 'Votre compte a été ouvert sur un autre appareil. Pour protéger votre espace, nous vous avons déconnecté·e ici (2 appareils maximum).',
  },

  // Crise
  'crise.title': { tu: 'Si tu traverses une crise', vous: 'Si vous traversez une crise' },
  'crise.intro': {
    tu: 'Si tu es en danger, si tu as des idées suicidaires ou si quelqu’un près de toi est en danger, appelle tout de suite. Tu n’es pas seul·e.',
    vous: 'Si vous êtes en danger, si vous avez des idées suicidaires ou si quelqu’un près de vous est en danger, appelez tout de suite. Vous n’êtes pas seul·e.',
  },
  'crise.call': 'Appeler le',
  'crise.guide': 'TEORA ne répond pas en temps réel et ne remplace pas les secours.',

  // La méthode
  'methode.title': 'La méthode Makuku Matatu',
  'methode.link': 'Découvrir la méthode Makuku Matatu →',
  'methode.intro': {
    tu: 'L’accompagnement du Centre TEORA s’appuie sur la méthode Makuku Matatu, inspirée de cadres spirituels africains. Voici ses repères : chacun ouvre aussi un thème de la Bibliothèque.',
    vous: 'L’accompagnement du Centre TEORA s’appuie sur la méthode Makuku Matatu, inspirée de cadres spirituels africains. Voici ses repères : chacun ouvre aussi un thème de la Bibliothèque.',
  },
  'methode.soon': 'TEORA présentera bientôt ce repère.',
  'methode.explore': 'Écouter et lire dans la Bibliothèque',

  // Journal
  'journal.private': { tu: '🔒 Privé — toi seul·e le lis', vous: '🔒 Privé — vous seul·e le lisez' },
  'journal.empty': { tu: 'Ton journal attend sa première page.', vous: 'Votre journal attend sa première page.' },

  // Divers
  'common.loading': 'Un instant…',
  'common.save': 'Enregistrer',
  'common.saved': 'Enregistré',
  'common.cancel': 'Annuler',
  'common.back': 'Retour',
  'common.error': { tu: 'Quelque chose n’a pas fonctionné. Réessaie dans un instant.', vous: 'Quelque chose n’a pas fonctionné. Réessayez dans un instant.' },
  'common.offline': 'Pas de connexion pour le moment.',
} satisfies Record<string, Entry>

export type StringKey = keyof typeof fr

export function translate(key: StringKey, tutoiement: boolean): string {
  const e = fr[key] as Entry
  if (typeof e === 'string') return e
  return tutoiement ? e.tu : e.vous
}
