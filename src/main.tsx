import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { App } from './App'
import { DataProvider } from './app/DataProvider'
import { LockGate } from './app/LockGate'
import { initTheme } from './app/theme'
import { ensureSeeded } from './db/seed'

// Keep the app fresh when a new version is deployed.
registerSW({ immediate: true })

// Apply the saved theme (light / dark / system) before first paint.
initTheme()

// Seed demo data once, before first render, so we never race StrictMode's
// double-invoked effects into a duplicate insert.
ensureSeeded()
  .catch((err) => console.error('Seeding failed', err))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <BrowserRouter>
          <LockGate>
            <DataProvider>
              <App />
            </DataProvider>
          </LockGate>
        </BrowserRouter>
      </StrictMode>,
    )
  })
