import { ref, watch } from 'vue'

export type ThemePreference = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'notso-theme'
const query = window.matchMedia('(prefers-color-scheme: dark)')

function read(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

const preference = ref<ThemePreference>(read())

/** Transitions are switched off for the instant the theme changes, so every surface flips together instead of fading at different speeds. */
function apply() {
  const root = document.documentElement
  const dark = preference.value === 'dark' || (preference.value === 'system' && query.matches)
  const theme = dark ? 'dark' : 'light'
  if (root.dataset.theme === theme) return
  root.classList.add('theme-switching')
  root.dataset.theme = theme
  void root.offsetWidth
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
}

watch(preference, (value) => {
  try {
    if (value === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for this session only.
  }
  apply()
})
query.addEventListener('change', apply)
apply()

export const useTheme = () => ({ preference })
