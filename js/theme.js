(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const key = 'hokyun-portfolio-theme'
  let preference
  let button

  function applyTheme() {
    const dark = preference ? preference === 'dark' : system.matches
    root.dataset.theme = dark ? 'dark' : 'light'
    if (button) {
      button.setAttribute('aria-pressed', String(dark))
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode'
    }
  }

  function restoreTheme() {
    try { preference = localStorage.getItem(key) } catch {
      // Use the in-memory preference if storage is blocked.
    }
    applyTheme()
  }

  restoreTheme()
  system.addEventListener('change', applyTheme)
  window.addEventListener('pageshow', restoreTheme)
  window.addEventListener('storage', restoreTheme)
  document.addEventListener('DOMContentLoaded', () => {
    button = document.createElement('button')
    button.type = 'button'
    button.className = 'theme-toggle'
    button.setAttribute('aria-label', 'Dark mode')
    button.innerHTML = `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path class="moon" d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/>
      <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/></g>
    </svg>`
    button.onclick = () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark'
      applyTheme()
      try { localStorage.setItem(key, preference) } catch {
        // Switching still works on the current page.
      }
    }
    applyTheme()
    document.querySelector('header nav').append(button)
  })
})()
