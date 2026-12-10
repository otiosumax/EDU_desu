import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/familjen-grotesk/600.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/jetbrains-mono/400.css'
import './styles/app.css'
import { Providers } from './app/providers'
import { MockFailure } from './shared/MockFailure'

/**
 * API подменён MSW: бэкенда ещё нет. Мок-режим включён и в сборке, и в контейнере,
 * потому что источник данных пока один. Выключается только явно: VITE_USE_MOCKS=0.
 */
async function enableMocks() {
  if (import.meta.env.VITE_USE_MOCKS === '0') return
  const { worker } = await import('./mocks/browser')
  await worker.start({ onUnhandledFrame: 'bypass', serviceWorker: { url: '/mockServiceWorker.js' } })
}

const root = createRoot(document.getElementById('root')!)

// Рендер после старта мока: иначе первый GET /auth/me уйдёт в пустой прокси.
void enableMocks()
  .then(() => {
    root.render(
      <StrictMode>
        <Providers />
      </StrictMode>,
    )
  })
  .catch((error: unknown) => {
    console.error('msw failed to start', error)
    root.render(
      <StrictMode>
        <MockFailure error={error} />
      </StrictMode>,
    )
  })
