import '@fontsource-variable/inter'
import '@fontsource-variable/geist'
import './styles/main.css'
import { createApp } from 'vue'
import { toast } from './composables/useToast'
import App from './app/App.vue'
import { router } from './app/router'

const app = createApp(App).use(router)

/** Nothing fails silently: an unexpected error is logged and the person is told, at most once every few seconds. */
let lastReport = 0
function report(error: unknown) {
  console.error(error)
  const now = Date.now()
  if (now - lastReport < 5000) return
  lastReport = now
  toast.error('Your notes are safe. Please try again.')
}
app.config.errorHandler = report
window.addEventListener('unhandledrejection', (event) => report(event.reason))

app.mount('#app')
