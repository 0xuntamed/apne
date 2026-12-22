import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { App } from './App'
import { DataProvider } from './app/DataProvider'
import { LockGate } from './app/LockGate'
import { initTheme } from './app/theme'

// Keep the app fresh when a new version is deployed.
registerSW({ immediate: true })

// Apply the saved theme (light / dark / system) before first paint.
initTheme()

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
