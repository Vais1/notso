// Captures the README screenshots into screenshots/.
//   DEMO_URL=http://localhost:5199 node demo/screenshots.mjs
import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const BASE = process.env.DEMO_URL ?? 'http://localhost:5199'
const out = (name) => fileURLToPath(new URL(`../screenshots/${name}.png`, import.meta.url))
const browser = await chromium.launch()

async function shoot(name, { layout, theme = 'light', viewport = { width: 1440, height: 900 }, open, scale = 1 }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, colorScheme: theme })
  await context.addInitScript(([l, t]) => { localStorage.setItem('notso-layout', l); localStorage.setItem('notso-theme', t) }, [layout, theme])
  const page = await context.newPage()
  await page.goto(BASE)
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Add sample notes' }).click()
  await page.getByRole('link', { name: 'Welcome to notso', exact: true }).first().waitFor()
  if (open) await page.getByRole('link', { name: open, exact: true }).first().click()
  await page.addStyleTag({ content: '[data-sileo-viewport]{display:none!important}' })
  await page.mouse.move(0, 0)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: out(name) })
  for (const n of (await (await page.request.get(`${BASE}/api/notes`)).json()).data) await page.request.delete(`${BASE}/api/notes/${n.id}`)
  await context.close()
  console.log('saved', name)
}

await shoot('split-light', { layout: 'split', open: 'Weekend trip to Lisbon' })
await shoot('split-dark', { layout: 'split', theme: 'dark', open: 'Meeting notes: design sync' })
await shoot('bento', { layout: 'bento' })
await shoot('mobile', { layout: 'cards', viewport: { width: 390, height: 844 }, scale: 2 })
await browser.close()
