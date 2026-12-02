import appConfig from '../app.config.json'

/** Nom de l'appli — se change uniquement dans app.config.json */
export const APP_NAME = appConfig.appName

export const CENTRE_NAME = 'Centre TEORA'

/** Fuseau de référence du Centre (Martinique, UTC-4) */
export const TIMEZONE = 'America/Martinique'

/** Termes de marque : toujours écrits exactement ainsi. */
export const BRAND = {
  methode: 'Makuku Matato',
  mweloNtangu: 'Mwelo Ntangu',
  mweloMuNtima: 'Mwelo mu Ntima',
  mweloLaka: 'Mwelo Laka',
  mweloMbunzu: 'Mwelo Mbunzu',
  sambila: 'Sambila',
} as const

/** Heures du soir : thème sombre automatique et écran « Soir » mis en avant */
export const EVENING_START_HOUR = 18
export const EVENING_END_HOUR = 5

/** L'Écoute : durée maximale d'un message vocal (secondes) */
export const VOICE_MAX_SECONDS = 180

/** Conservation des données après la fin de l'accès (années sans connexion) */
export const RETENTION_YEARS = 3

/** Version de la politique de confidentialité acceptée à l'inscription */
export const CONSENT_VERSION = '2026-12-v1'

/**
 * Numéros d'urgence — À VÉRIFIER avant la mise en ligne.
 * Passe `verified` à true une fois la vérification faite.
 */
export const CRISIS = {
  verified: false,
  numbers: [
    { number: '15', label: 'SAMU — urgence médicale' },
    { number: '112', label: 'Numéro d’urgence européen' },
    { number: '3114', label: 'Prévention du suicide — 24 h/24, 7 j/7, gratuit' },
  ],
}
