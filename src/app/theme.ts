export type Theme = 'light' | 'dark' | 'system'

const KEY = 'apne-theme'

export function getTheme(): Theme {
  try {
    return (localStorage.getItem(KEY) as Theme) || 'system'
  } catch {
    return 'system'
  }
}

function prefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
}

export function applyTheme(theme: Theme): void {
  const dark = theme === 'dark' || (theme === 'system' && prefersDark())
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  // Pin the token guards so a forced choice beats the media query.
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
  syncThemeColor()
}

/** Match the phone's status bar to the ground of the current screen. */
export function syncThemeColor(): void {
  const colour = getComputedStyle(document.documentElement).getPropertyValue('--g').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
}

export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    /* ignore */
  }
  applyTheme(theme)
}

/** Apply the saved theme and keep "system" in sync with the OS. */
export function initTheme(): void {
  applyTheme(getTheme())
  window
    .matchMedia?.('(prefers-color-scheme: dark)')
    .addEventListener('change', () => {
      if (getTheme() === 'system') applyTheme('system')
    })
}
