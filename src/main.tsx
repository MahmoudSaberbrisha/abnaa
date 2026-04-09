import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Disable PWA registration inside Lovable preview to avoid stale cached UI.
const isLovablePreview =
  window.location.hostname.includes("lovableproject.com") ||
  window.location.hostname.includes("lovable.app")

if (import.meta.env.PROD && !isLovablePreview) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          setInterval(() => {
            registration.update()
          }, 60 * 1000)
        }
      },
      onNeedRefresh() {
        window.location.reload()
      },
    })
  })
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => registration.unregister())
  })
}

createRoot(document.getElementById("root")!).render(<App />);
