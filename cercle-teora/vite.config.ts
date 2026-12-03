import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

import appConfig from './app.config.json'

// Nom de l'appli : à changer UNIQUEMENT dans app.config.json
const APP_NAME = appConfig.appName

/**
 * Garde-fou : la clé publiée dans l'appli doit être la clé « anon / public ».
 * Un jeton personnel (sbp_…), une clé secrète (sb_secret_…) ou la clé
 * service_role donneraient un accès complet à n'importe quel visiteur.
 */
function assertPublicSupabaseKey(key: string | undefined) {
  if (!key) return
  const k = key.trim()
  let role = ''
  if (k.startsWith('eyJ')) {
    try { role = JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString()).role ?? '' } catch { /* clé illisible */ }
  }
  if (k.startsWith('sbp_') || k.startsWith('sb_secret_') || role === 'service_role') {
    throw new Error(
      '\n⛔ VITE_SUPABASE_ANON_KEY ne contient pas la clé publique « anon ».\n' +
      '   Elle contient un jeton personnel ou une clé secrète : publier le site l\'exposerait à tout le monde.\n' +
      '   Supprime ce jeton dans Supabase, puis mets la clé anon (Project Settings → API Keys → Legacy → anon).\n',
    )
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  assertPublicSupabaseKey(env.VITE_SUPABASE_ANON_KEY)
  return {
  plugins: [
    react(),
    { name: 'app-name', transformIndexHtml: (html) => html.replace('%APP_NAME%', APP_NAME) },
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      injectManifest: {
        // Uniquement la coquille de l'app : jamais d'audio en cache.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
      manifest: {
        name: APP_NAME,
        short_name: appConfig.appShortName,
        description: 'Le cercle privé du Centre TEORA',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6fbf9',
        theme_color: '#7fc4b0',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}
})
