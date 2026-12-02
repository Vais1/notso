// Applies the saved theme before first paint so there is no flash. Kept as a file so the CSP can forbid inline scripts.
;(function () {
  var pref = null
  try {
    pref = localStorage.getItem('notso-theme')
  } catch (e) {}
  var dark = pref === 'dark' || (pref !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
})()
