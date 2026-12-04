import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import './index.css'
import { AuthProvider } from './auth/AuthProvider'
import App from './App'

// Mise à jour : à chaque retour dans l'appli et toutes les heures, on vérifie s'il existe
// une nouvelle version ; elle s'installe et la page se recharge toute seule.
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return
    const verifier = () => { if (navigator.onLine) reg.update().catch(() => undefined) }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifier() })
    window.setInterval(verifier, 60 * 60 * 1000)
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
