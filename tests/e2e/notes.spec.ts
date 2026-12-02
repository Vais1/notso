import { expect, test, type Page } from '@playwright/test'

const titleField = (page: Page) => page.getByLabel('Note title').filter({ visible: true })

const status = (page: Page) => page.getByTestId('save-status')
const content = (page: Page) => page.locator('[role=dialog] [aria-label="Note content"], [aria-label="Note content"]:not([inert] *)')
const modifier = process.platform === 'darwin' ? 'Meta' : 'Control'
const doc = (...paragraphs: string[]) => ({ type: 'doc', content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })) })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('notso-layout')) localStorage.setItem('notso-layout', 'cards')
  })
})

async function start(page: Page) {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
}

async function seed(page: Page, title: string, text: string, extra: Record<string, unknown> = {}) {
  const res = await page.request.post('/api/notes', { data: { title, content: doc(text), ...extra } })
  expect(res.status()).toBe(201)
  return ((await res.json()) as { data: { id: string } }).data.id
}

test('quick capture happens in place, without leaving the page', async ({ page }) => {
  await start(page)
  await expect(page.getByRole('heading', { name: 'Notes you add appear here' })).toBeVisible()

  await page.getByRole('button', { name: 'Take a note…' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(content(page)).toBeFocused()
  await page.keyboard.type('Call the dentist about Tuesday')
  await titleField(page).fill('Dentist')
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })

  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('link', { name: 'Dentist' })).toBeVisible()
  await expect(page.locator('article').getByText('Call the dentist about Tuesday')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)

  await page.reload()
  await expect(page.getByRole('link', { name: 'Dentist' })).toBeVisible()
})

test('an empty capture creates nothing, and clearing a note out removes it', async ({ page }) => {
  await start(page)
  await page.getByRole('button', { name: 'Take a note…' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Notes you add appear here' })).toBeVisible()

  await seed(page, 'Temporary', 'to be emptied')
  await page.reload()
  await page.getByRole('link', { name: 'Temporary' }).click()
  await titleField(page).fill('')
  await content(page).click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Delete')
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Notes you add appear here' })).toBeVisible()
})

test('opens a note as a sheet, edits, then search, pin, colour and delete from the card', async ({ page }) => {
  await seed(page, 'Trip plan', 'Pack light')
  await start(page)

  await page.getByRole('link', { name: 'Trip plan' }).click()
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}$/)
  await expect(titleField(page)).toHaveValue('Trip plan')
  await content(page).click()
  await page.keyboard.press('Control+A')
  await page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Bold', exact: true }).click()
  await expect(page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Bold', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await page.reload()
  await expect(content(page).locator('strong')).toHaveText('Pack light')

  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('link', { name: 'Trip plan' })).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search notes' }).fill('pack')
  await expect(page).toHaveURL(/q=pack/)
  await expect(page.getByRole('link', { name: 'Trip plan' })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search notes' }).fill('zzz')
  await expect(page.getByRole('heading', { name: 'No matching notes' })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search notes' }).fill('')
  await expect(page.getByRole('link', { name: 'Trip plan' })).toBeVisible()

  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: 'Pin' }).click()
  await expect(page.getByRole('heading', { name: 'Pinned' })).toBeVisible()

  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: 'Colour' }).click()
  await page.getByRole('menuitem', { name: 'Blue' }).click()
  await expect(page.locator('article[data-note-color="blue"]')).toBeVisible()

  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Delete this note?' })
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('link', { name: 'Trip plan' })).toBeVisible()
  await page.getByRole('button', { name: 'Note actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await dialog.getByRole('button', { name: 'Delete note' }).click()
  await expect(page.getByRole('link', { name: 'Trip plan' })).toBeHidden()
})

test('every toolbar control runs a real editor command', async ({ page }) => {
  const id = await seed(page, 'Formatting', 'hello world')
  await page.goto(`/notes/${id}`)
  await content(page).click()
  await page.keyboard.press('Control+A')

  const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
  const click = (name: string) => toolbar.getByRole('button', { name, exact: true }).click()
  const pick = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Italic')
  await click('Underline')
  await click('Strikethrough')
  await expect(content(page).locator('em')).toBeVisible()
  await expect(content(page).locator('u')).toBeVisible()
  await expect(content(page).locator('s')).toBeVisible()

  await click('Highlight')
  await pick('Yellow')
  await expect(content(page).locator('mark')).toBeVisible()
  await click('Text colour')
  await pick('Red')
  await expect(content(page).locator('[style*="color"]').first()).toBeVisible()

  await page.getByRole('button', { name: /^Text alignment/ }).click()
  await page.getByRole('menuitem', { name: 'Align center' }).click()
  await expect(content(page).locator('p[style*="text-align: center"]')).toBeVisible()

  await page.getByRole('button', { name: /^Text style/ }).click()
  await page.getByRole('menuitem', { name: 'Heading 2' }).click()
  await expect(content(page).locator('h2')).toHaveText('hello world')
  await page.getByRole('button', { name: /^Text style/ }).click()
  await page.getByRole('menuitem', { name: 'Paragraph' }).click()

  await click('Bulleted list')
  await expect(content(page).locator('ul li').first()).toBeVisible()
  await click('Numbered list')
  await expect(content(page).locator('ol li').first()).toBeVisible()
  await click('Quote')
  await expect(content(page).locator('blockquote')).toBeVisible()

  await click('Clear formatting')
  await expect(content(page).locator('em, u, s, mark, blockquote, ol, ul')).toHaveCount(0)
  await click('Undo')
  await expect(content(page).locator('blockquote, ol, ul, em, u, s, mark').first()).toBeVisible()
  await click('Redo')
  await expect(content(page).locator('em, u, s, mark, blockquote, ol, ul')).toHaveCount(0)
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
})

test('links: add with the keyboard, persist, and block unsafe addresses', async ({ page }) => {
  await start(page)
  await page.getByRole('button', { name: 'Take a note…' }).click()
  await page.keyboard.type('Docs')
  await page.keyboard.press('Control+A')
  await page.keyboard.press(`${modifier}+k`)
  const input = page.getByLabel('Link address')
  await expect(input).toBeFocused()
  await input.fill('javascript:alert(1)')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByRole('alert')).toContainText('Enter a web address')
  await input.fill('example.com')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(content(page).locator('a')).toHaveAttribute('href', 'https://example.com')
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('link', { name: 'Untitled' }).click()
  await expect(content(page).locator('a')).toHaveAttribute('href', 'https://example.com')
})

test('each browser context gets its own private workspace', async ({ page, browser }) => {
  const id = await seed(page, 'Mine only', 'secret')
  await start(page)
  await expect(page.getByRole('link', { name: 'Mine only' })).toBeVisible()

  const other = await browser.newContext()
  const stranger = await other.newPage()
  await stranger.addInitScript(() => localStorage.setItem('notso-layout', 'cards'))
  await stranger.goto(`/notes/${id}`)
  await expect(stranger.getByRole('heading', { name: 'Note not found' })).toBeVisible()
  await stranger.goto('/')
  await expect(stranger.getByRole('heading', { name: 'Notes you add appear here' })).toBeVisible()
  await other.close()
})

test('a failed save is visible, keeps the text, and recovers on retry', async ({ page }) => {
  const id = await seed(page, 'Original', 'body')
  await page.goto(`/notes/${id}`)
  await expect(titleField(page)).toHaveValue('Original')
  let failing = true
  await page.route('**/api/notes/*', (route) => {
    if (route.request().method() === 'PATCH' && failing) return route.fulfill({ status: 500, json: { error: { code: 'INTERNAL_ERROR', message: 'boom' } } })
    return route.continue()
  })
  await titleField(page).fill('Survives errors')
  await expect(status(page)).toHaveAttribute('data-status', 'error', { timeout: 5000 })
  await expect(titleField(page)).toHaveValue('Survives errors')
  failing = false
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await page.reload()
  await expect(titleField(page)).toHaveValue('Survives errors')
})

test('an edit made in another tab is detected instead of being overwritten', async ({ page, context }) => {
  const id = await seed(page, 'Original', 'body')
  await page.goto(`/notes/${id}`)
  await expect(titleField(page)).toHaveValue('Original')

  const second = await context.newPage()
  await second.goto(`/notes/${id}`)
  await titleField(second).fill('From tab two')
  await expect(status(second)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })

  await titleField(page).fill('From tab one')
  await expect(page.getByRole('alert')).toContainText('changed in another tab')
  await page.getByRole('button', { name: 'Load latest' }).click()
  await expect(titleField(page)).toHaveValue('From tab two')
  await expect(status(page)).toHaveAttribute('data-status', 'saved')
})

test('keyboard: N starts a note, Escape saves and closes it', async ({ page }) => {
  await start(page)
  await page.keyboard.press('n')
  await expect(content(page)).toBeFocused()
  await page.keyboard.type('Captured with the keyboard')
  await expect(status(page)).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await page.keyboard.press('Escape')
  await expect(page.locator('article').getByText('Captured with the keyboard')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Done' })).toBeHidden()
})

test('theme: the slider switches to dark and it persists across reloads', async ({ page }) => {
  await start(page)
  await page.getByRole('radio', { name: 'Dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('radio', { name: 'Light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})
