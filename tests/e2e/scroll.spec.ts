import { expect, test, type Page } from '@playwright/test'

const para = (i: number) => ({ type: 'paragraph', content: [{ type: 'text', text: `Paragraph ${i} with enough words in it to fill a whole line of text in the editor.` }] })
const longDoc = (n: number) => ({ type: 'doc', content: Array.from({ length: n }, (_, i) => para(i + 1)) })

async function seedMany(page: Page, count: number) {
  await Promise.all(Array.from({ length: count }, (_, i) => page.request.post('/api/notes', { data: { title: `Note ${i + 1}`, content: longDoc(2) } })))
  const res = await page.request.post('/api/notes', { data: { title: 'The long one', content: longDoc(70) } })
  return ((await res.json()) as { data: { id: string } }).data.id
}

async function start(page: Page, layout: string) {
  await page.addInitScript((l) => {
    if (!localStorage.getItem('notso-layout')) localStorage.setItem('notso-layout', l)
  }, layout)
  await page.goto('/')
  await page.waitForLoadState('networkidle')
}

test.describe('desktop split view', () => {
  test('the page runs to the bottom of the screen, both panes scroll, and the top bar has no shadow', async ({ page }) => {
    await start(page, 'split')
    const id = await seedMany(page, 24)
    await page.goto(`/notes/${id}`)
    const editor = page.getByRole('region', { name: 'Note editor' })
    await expect(editor.getByLabel('Note title')).toHaveValue('The long one')

    const viewport = page.viewportSize()!
    const box = await editor.boundingBox()
    expect(Math.round(box!.y + box!.height)).toBe(viewport.height)

    const left = await page.locator('aside .overflow-y-auto').evaluate(async (el) => {
      el.scrollTop = 400
      await new Promise((r) => requestAnimationFrame(r))
      return { scrollable: el.scrollHeight > el.clientHeight, moved: el.scrollTop > 0 }
    })
    expect(left).toEqual({ scrollable: true, moved: true })

    const right = await editor.locator('.overflow-y-auto').first().evaluate(async (el) => {
      el.scrollTop = 600
      await new Promise((r) => requestAnimationFrame(r))
      return { scrollable: el.scrollHeight > el.clientHeight, moved: el.scrollTop > 0 }
    })
    expect(right).toEqual({ scrollable: true, moved: true })
    await expect(editor.getByRole('toolbar', { name: 'Formatting' })).toBeInViewport()

    const header = await page.locator('header').first().evaluate((el) => {
      const s = getComputedStyle(el)
      return { shadow: s.boxShadow, blur: s.backdropFilter, filter: s.filter }
    })
    expect(header).toEqual({ shadow: 'none', blur: 'none', filter: 'none' })
  })

  test('the selection toolbar stays visible when the text is right under the ribbon', async ({ page }) => {
    await start(page, 'split')
    const id = await seedMany(page, 3)
    await page.goto(`/notes/${id}`)
    const content = page.getByRole('region', { name: 'Note editor' }).getByLabel('Note content')
    await content.click()
    await page.keyboard.press('Control+Home')
    await page.keyboard.press('Shift+End')
    const bubble = page.getByRole('toolbar', { name: 'Format selection' })
    await expect(bubble).toBeVisible()
    const clear = await bubble.evaluate((el) => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      const ribbon = document.querySelector('[role=toolbar][aria-label=Formatting]')!.getBoundingClientRect()
      return { onTop: !!hit && el.contains(hit), overlapsRibbonButtons: r.top < ribbon.bottom && r.bottom > ribbon.top }
    })
    expect(clear.onTop).toBe(true)
    await bubble.getByRole('button', { name: 'Bold' }).click()
    await expect(content.locator('strong').first()).toBeVisible()
  })
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('the list scrolls with a pinned top bar, and a long note scrolls with its toolbar in reach', async ({ page }) => {
    await start(page, 'split')
    const id = await seedMany(page, 24)
    await page.reload()
    await expect(page.getByRole('link', { name: 'Note 1', exact: true })).toBeVisible()

    const list = await page.evaluate(async () => {
      window.scrollTo(0, 99999)
      await new Promise((r) => setTimeout(r, 150))
      return { scrollable: document.documentElement.scrollHeight > innerHeight, moved: scrollY > 0, headerTop: Math.round(document.querySelector('header')!.getBoundingClientRect().top), overflowX: document.documentElement.scrollWidth > innerWidth }
    })
    expect(list).toEqual({ scrollable: true, moved: true, headerTop: 0, overflowX: false })

    await page.goto(`/notes/${id}`)
    const sheet = page.getByRole('dialog')
    await expect(sheet.getByLabel('Note title')).toHaveValue('The long one')
    const scroll = await sheet.locator('.overflow-y-auto').first().evaluate(async (el) => {
      el.scrollTop = 99999
      await new Promise((r) => requestAnimationFrame(r))
      return { scrollable: el.scrollHeight > el.clientHeight, moved: el.scrollTop > 0 }
    })
    expect(scroll).toEqual({ scrollable: true, moved: true })
    const bar = await sheet.getByRole('toolbar', { name: 'Formatting' }).boundingBox()
    expect(bar!.y + bar!.height).toBeLessThanOrEqual(844)
    const sheetBox = await sheet.boundingBox()
    expect(Math.round(sheetBox!.height)).toBe(844)
    expect(Math.round(sheetBox!.width)).toBe(390)
  })

  test('every layout fits a phone without sideways scrolling', async ({ page }) => {
    await start(page, 'cards')
    await seedMany(page, 6)
    for (const layout of ['cards', 'bento', 'board', 'table', 'list']) {
      await page.evaluate((l) => localStorage.setItem('notso-layout', l), layout)
      await page.goto('/')
      await expect(page.getByRole('link', { name: 'Note 1', exact: true })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
      expect(overflow, `${layout} overflows sideways`).toBe(false)
    }
  })
})
