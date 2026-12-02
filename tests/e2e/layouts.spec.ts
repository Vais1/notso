import { expect, test, type Page } from '@playwright/test'

const titleField = (page: Page) => page.getByLabel('Note title').filter({ visible: true })

const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })

async function seed(page: Page, title: string, text: string, extra: Record<string, unknown> = {}) {
  const res = await page.request.post('/api/notes', { data: { title, content: doc(text), ...extra } })
  expect(res.status()).toBe(201)
  return ((await res.json()) as { data: { id: string } }).data.id
}

async function start(page: Page, layout: string) {
  await page.addInitScript((l) => {
    if (!localStorage.getItem('notso-layout')) localStorage.setItem('notso-layout', l)
  }, layout)
  await page.goto('/')
  await page.waitForLoadState('networkidle')
}

async function chooseLayout(page: Page, label: string) {
  await page.getByRole('button', { name: 'Layout' }).click()
  await page.getByRole('menuitem', { name: new RegExp(`^${label}`) }).click()
}

test('the layout switcher changes how the same notes are shown', async ({ page }) => {
  await start(page, 'cards')
  await seed(page, 'Alpha', 'first note', { color: 'yellow', isPinned: true })
  await seed(page, 'Beta', 'second note', { color: 'blue' })
  await seed(page, 'Gamma', 'third note')
  await page.reload()

  await expect(page.getByRole('link', { name: 'Alpha' })).toBeVisible()
  await expect(page.locator('article')).toHaveCount(3)

  await chooseLayout(page, 'Bento')
  await expect(page.locator('article')).toHaveCount(3)

  await chooseLayout(page, 'Board')
  await expect(page.getByRole('region', { name: 'Yellow notes' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Blue notes' })).toBeVisible()

  await chooseLayout(page, 'Table')
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(4)

  await chooseLayout(page, 'List')
  await expect(page.locator('article')).toHaveCount(3)

  await chooseLayout(page, 'Split')
  await expect(page.getByRole('region', { name: 'Note editor' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Note editor' })).toBeVisible()
})

test('table rows open the note and the headers sort', async ({ page }) => {
  await start(page, 'table')
  await seed(page, 'Banana', 'b')
  await seed(page, 'Apple', 'a')
  await page.reload()
  await page.getByRole('button', { name: 'Note', exact: true }).click()
  const titles = page.getByRole('row').getByRole('link')
  await expect(titles.first()).toHaveText('Apple')
  await titles.first().click()
  await expect(titleField(page)).toHaveValue('Apple')
})

test('split view: pick a note, edit it beside the list, slide the list away, go full screen', async ({ page }) => {
  await start(page, 'split')
  await seed(page, 'First', 'one')
  await seed(page, 'Second', 'two')
  await page.reload()

  const editor = page.getByRole('region', { name: 'Note editor' })
  await expect(editor.getByLabel('Note title')).toBeVisible()
  await page.getByRole('link', { name: 'First' }).click()
  await expect(editor.getByLabel('Note title')).toHaveValue('First')
  await expect(page.getByRole('link', { name: 'Second' })).toBeVisible()

  await editor.getByLabel('Note title').fill('First, renamed')
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await page.getByRole('link', { name: 'Second' }).click()
  await expect(editor.getByLabel('Note title')).toHaveValue('Second')
  await expect(page.getByRole('link', { name: 'First, renamed' })).toBeVisible()

  const list = page.locator('aside')
  await page.getByRole('button', { name: 'Hide notes list' }).click()
  await expect(list).toHaveAttribute('aria-hidden', 'true')
  // the list slides away over half a second, so wait for the editor to finish widening
  await expect.poll(async () => (await editor.boundingBox())!.width).toBeGreaterThan(1200)
  await page.getByRole('button', { name: 'Show notes list' }).click()
  await expect(list).toHaveAttribute('aria-hidden', 'false')

  await page.getByRole('button', { name: 'Full screen' }).click()
  await expect(page.getByRole('button', { name: 'Exit full screen' })).toBeVisible()
  const box = await editor.boundingBox()
  const viewport = page.viewportSize()!
  expect(Math.round(box!.width)).toBe(viewport.width)
  expect(Math.round(box!.height)).toBe(viewport.height)
  await page.getByRole('button', { name: 'Exit full screen' }).click()
  await expect(page.getByRole('button', { name: 'Full screen' })).toBeVisible()
})

test('split view: a new note is written beside the list and appears in it', async ({ page }) => {
  await start(page, 'split')
  await seed(page, 'Existing', 'here')
  await page.reload()
  await page.getByRole('button', { name: 'New note' }).click()
  const editor = page.getByRole('region', { name: 'Note editor' })
  await expect(editor.getByLabel('Note title')).toBeFocused()
  await editor.getByLabel('Note title').fill('Fresh idea')
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', { timeout: 5000 })
  await expect(page.getByRole('link', { name: 'Fresh idea' })).toBeVisible()
})

test('notes can be labelled with an icon', async ({ page }) => {
  await start(page, 'cards')
  const id = await seed(page, 'Groceries', 'milk')
  await page.reload()
  await page.getByRole('link', { name: 'Groceries' }).click()
  await page.getByRole('button', { name: 'Note icon' }).click()
  await page.getByRole('radio', { name: 'Shopping' }).click()
  await expect.poll(async () => ((await (await page.request.get(`/api/notes/${id}`)).json()) as { data: { icon: string } }).data.icon).toBe('cart')
})

test('selecting text shows a formatting toolbar next to it', async ({ page }) => {
  await start(page, 'cards')
  const id = await seed(page, 'Select me', 'hello there')
  await page.goto(`/notes/${id}`)
  const content = page.locator('[role=dialog] [aria-label="Note content"], [aria-label="Note content"]:not([inert] *)')
  await content.click()
  await page.keyboard.press('Control+A')
  const bubble = page.getByRole('toolbar', { name: 'Format selection' })
  await expect(bubble).toBeVisible()
  await bubble.getByRole('button', { name: 'Bold' }).click()
  await expect(content.locator('strong')).toHaveText('hello there')
  await page.keyboard.press('ArrowRight')
  await expect(bubble).toBeHidden()
})

test('typing / opens a command menu', async ({ page }) => {
  await start(page, 'cards')
  const id = await seed(page, 'Slash', 'x')
  await page.goto(`/notes/${id}`)
  const content = page.locator('[role=dialog] [aria-label="Note content"], [aria-label="Note content"]:not([inert] *)')
  await content.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  await page.keyboard.type('/head')
  await expect(page.getByRole('listbox', { name: 'Insert a block' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(content.locator('h1')).toBeVisible()
})

test('the composer grows in one continuous motion', async ({ page }) => {
  await start(page, 'cards')
  const heights = await page.evaluate(async () => {
    const card = Array.from(document.querySelectorAll('div')).find((d) => d.className.includes('max-w-2xl') && d.querySelector('button'))!
    const samples: number[] = [card.getBoundingClientRect().height]
    ;Array.from(card.querySelectorAll('button')).find((b) => b.textContent?.includes('Take a note'))!.click()
    const start = performance.now()
    while (performance.now() - start < 900) {
      await new Promise((r) => requestAnimationFrame(r))
      samples.push(card.getBoundingClientRect().height)
    }
    return samples
  })
  const final = heights.at(-1)!
  expect(final).toBeGreaterThan(heights[0]! + 150)
  for (let i = 1; i < heights.length; i++) expect(heights[i]!).toBeGreaterThanOrEqual(heights[i - 1]! - 1)
  const biggestJump = Math.max(...heights.slice(1).map((h, i) => h - heights[i]!))
  expect(biggestJump).toBeLessThan(110)
})

test('filtering by colour moves cards smoothly instead of snapping', async ({ page }) => {
  await start(page, 'cards')
  await seed(page, 'Y1', 'a', { color: 'yellow' })
  await seed(page, 'B1', 'b', { color: 'blue' })
  await seed(page, 'Y2', 'c', { color: 'yellow' })
  await page.reload()
  await expect(page.locator('article')).toHaveCount(3)
  const y2 = page.locator('article', { hasText: 'Y2' })
  const before = await y2.evaluate((el) => (el.parentElement!.parentElement as HTMLElement).style.transform)
  await page.getByRole('button', { name: 'Yellow' }).click()
  await expect(page.locator('article')).toHaveCount(2)
  const after = await y2.evaluate((el) => (el.parentElement!.parentElement as HTMLElement).style.transition)
  expect(after).toContain('transform')
  expect(before).not.toBe('')
})

test('inside a coloured note the accent is that colour, and the open note is marked without an outline', async ({ page }) => {
  await start(page, 'split')
  await seed(page, 'Blue one', 'b', { color: 'blue' })
  await seed(page, 'Plain one', 'p')
  await page.reload()
  const editor = page.getByRole('region', { name: 'Note editor' })
  await page.getByRole('link', { name: 'Blue one' }).click()
  await expect(titleField(page)).toHaveValue('Blue one')

  const vars = await page.evaluate(() => {
    const panel = document.querySelector('[aria-label="Note editor"] [data-note-color]') as HTMLElement
    const read = (el: Element) => getComputedStyle(el).getPropertyValue('--primary').trim()
    return { root: read(document.documentElement), panel: read(panel), color: panel.dataset.noteColor }
  })
  expect(vars.color).toBe('blue')
  expect(vars.panel).not.toBe(vars.root)

  const card = page.locator('article', { hasText: 'Blue one' })
  await expect(card).toHaveClass(/note-selected/)
  const look = await card.evaluate((el) => {
    const s = getComputedStyle(el)
    return { outline: s.outlineStyle, ring: s.boxShadow.includes('inset') || /0px 0px 0px 2px/.test(s.boxShadow), border: s.borderTopWidth }
  })
  expect(look).toEqual({ outline: 'none', ring: false, border: '0px' })
  await expect(editor).toBeVisible()
})

test('switching theme flips every surface at the same instant', async ({ page }) => {
  await start(page, 'cards')
  await seed(page, 'Tinted', 'x', { color: 'yellow' })
  await page.reload()
  await expect(page.locator('article')).toHaveCount(1)
  const sampled = await page.evaluate(async () => {
    const card = document.querySelector('article') as HTMLElement
    const radios = Array.from(document.querySelectorAll('[role=radio]')) as HTMLElement[]
    radios.find((r) => r.getAttribute('aria-label') === 'Dark theme')!.click()
    const samples: string[] = []
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => requestAnimationFrame(r))
      samples.push(getComputedStyle(card).backgroundColor + '|' + getComputedStyle(document.body).backgroundColor)
    }
    return samples
  })
  // No in-between colours: every sample is already the final dark value.
  expect(new Set(sampled).size).toBe(1)
})
