// Records a short walkthrough of the app as demo/notso-demo.webm.
//   node demo/record-demo.mjs                       (records the live site)
//   DEMO_URL=http://localhost:5173 node demo/record-demo.mjs
// Convert for sharing: ffmpeg -i demo/notso-demo.webm -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart demo/notso-demo.mp4
// The demo deletes every note it creates, so it leaves the workspace empty.
// It starts in the Split layout with an empty workspace.
import { chromium } from '@playwright/test'
import { mkdirSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BASE = process.env.DEMO_URL ?? 'https://notso.awasmaan.workers.dev'
const SIZE = { width: 1280, height: 720 }
const TMP = fileURLToPath(new URL('./.recording/', import.meta.url))

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: TMP, size: SIZE }, colorScheme: 'light' })
const page = await context.newPage()

// Playwright's video has no pointer, so draw one that follows the mouse.
await page.addInitScript(() => {
  localStorage.setItem('notso-theme', 'light')
  localStorage.setItem('notso-layout', 'split')
  addEventListener('DOMContentLoaded', () => {
    const dot = document.createElement('div')
    dot.style.cssText = 'position:fixed;z-index:2147483647;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(20,20,30,.55);border:2px solid #fff;pointer-events:none;transition:transform .12s'
    document.body.append(dot)
    addEventListener('mousemove', (e) => { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px' }, true)
    addEventListener('mousedown', () => { dot.style.transform = 'scale(.7)' }, true)
    addEventListener('mouseup', () => { dot.style.transform = '' }, true)
  })
})

const wait = (ms) => page.waitForTimeout(ms)
const saved = () => page.waitForSelector('[data-testid=save-status][data-status=saved]', { timeout: 8000 })

async function move(loc) {
  const box = await loc.boundingBox()
  if (!box) throw new Error('target not visible')
  const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.move(to.x, to.y, { steps: 22 })
}
async function tap(loc, pause = 500) {
  await move(loc)
  await wait(150)
  await loc.click()
  await wait(pause)
}
const type = (text, delay = 38) => page.keyboard.type(text, { delay })
const card = (title) => page.locator('article', { has: page.getByRole('link', { name: title }) })
// a closing menu can briefly coexist with the next one, so take the newest
const item = (name) => page.getByRole('menuitem', { name, exact: true }).last()
const layout = async (label) => {
  await tap(page.getByRole('button', { name: 'Layout' }), 350)
  await tap(page.getByRole('menuitem', { name: new RegExp(`^${label}`) }), 1700)
}

const editor = page.getByRole('region', { name: 'Note editor' })
const body = editor.getByLabel('Note content')
const title = editor.getByLabel('Note title')
const openFromList = (name, pause = 1500) => tap(page.getByRole('link', { name, exact: true }).first(), pause)
const shot = async (name) => process.env.DEMO_SHOT && page.screenshot({ path: `${process.env.DEMO_SHOT}/${name}.png` })

await page.goto(BASE)
await page.waitForLoadState('networkidle')
await wait(1800)

// 1. A fresh workspace in the Split layout: add the sample notes
await tap(page.getByRole('button', { name: 'Add sample notes' }), 2200)
await shot('after-samples')

// 2. Read notes beside the list
await openFromList('Welcome to notso', 2000)
await openFromList('Weekend trip to Lisbon', 1800)
await openFromList('Meeting notes: design sync', 1800)

// 3. Edit in place, with the selection toolbar
await tap(body, 300)
await page.keyboard.press('Control+End')
await type(' Share the notes with the team.')
await page.keyboard.press('Control+A')
await wait(700)
await page.keyboard.press('Control+B')
await wait(900)
await page.keyboard.press('Control+End')
await saved()
await wait(1200)

// 4. A brand-new note
await tap(page.getByRole('button', { name: 'New note' }).first(), 900)
await tap(title, 200)
await type('Ideas for the weekend')
await tap(body, 200)
await type('Farmers market, a long walk by the river, and finally fix the bike.')
await saved()
await wait(1200)

// 5. Search
const search = page.getByRole('searchbox', { name: 'Search notes' })
await tap(search, 200)
await type('lisbon', 110)
await wait(1700)
await search.fill('')
await wait(900)

// 6. Hide and show the list
await tap(page.getByRole('button', { name: 'Hide notes list' }), 1500)
await tap(page.getByRole('button', { name: 'Show notes list' }), 1400)

// 7. Layouts
for (const name of ['Cards', 'Bento', 'Board', 'Table', 'List', 'Split']) await layout(name)

// 8. Dark theme
await tap(page.getByRole('radio', { name: 'Dark theme' }), 1800)
await tap(page.getByRole('radio', { name: 'Light theme' }), 1200)

// 9. Delete with a confirmation
const dialog = page.getByRole('alertdialog')
await tap(card('Pasta night').getByRole('button', { name: 'Note actions' }), 400)
await tap(item('Delete'), 800)
await tap(dialog.getByRole('button', { name: 'Cancel' }), 1000)
await tap(card('Pasta night').getByRole('button', { name: 'Note actions' }), 400)
await tap(item('Delete'), 800)
await tap(dialog.getByRole('button', { name: 'Delete note' }), 600)
await shot('after-delete')
await wait(2600)

// Leave the workspace empty (off camera, after the last frame that matters)
const all = (await (await page.request.get(`${BASE}/api/notes`)).json()).data
for (const n of all) await page.request.delete(`${BASE}/api/notes/${n.id}`)

const file = await page.video().path()
await context.close()
await browser.close()
renameSync(file, fileURLToPath(new URL('./notso-demo.webm', import.meta.url)))
rmSync(TMP, { recursive: true, force: true })
console.log('recorded demo/notso-demo.webm')
