import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/familjen-grotesk/600.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/jetbrains-mono/400.css'
import './i18n'
import './styles/app.css'
import { Providers } from './app/providers'

// В dev API подменён MSW: бэкенда ещё нет. Отключается VITE_USE_MOCKS=0.
async function enableMocks() {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCKS === '0') return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', serviceWorker: { url: '/mockServiceWorker.js' } })
}

const root = createRoot(document.getElementById('root')!)

// Рендер после старта мока: иначе первый GET /auth/me уйдёт в пустой прокси.
void enableMocks()
  .catch((error: unknown) => {
    console.warn('msw failed to start', error)
  })
  .then(() => {
    root.render(
      <StrictMode>
        <Providers />
      </StrictMode>,
    )
  })
