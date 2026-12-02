import { expect, test, type Page } from '@playwright/test'

const titleField = (page: Page) => page.getByLabel('Note title').filter({ visible: true })

const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
]

async function seed(page: Page) {
  const make = async (title: string, text: string, pinned = false) => {
    const res = await page.request.post('/api/notes', {
      data: { title, isPinned: pinned, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] } },
    })
    expect(res.status()).toBe(201)
  }
  await make('Groceries', 'Oat milk, eggs, sourdough, tomatoes and a very long line of text that should wrap neatly inside the card without overflowing', true)
  await make('Reading list', 'The pragmatic programmer. A philosophy of software design. Designing data-intensive applications.')
  await make('A very long title that keeps going and going so that it has to wrap or clamp gracefully on small screens', 'Short')
  await make('', 'Untitled thought')
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('notso-layout')) localStorage.setItem('notso-layout', 'cards')
  })
})

for (const size of sizes) {
  test(`no horizontal overflow and a usable editor at ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await seed(page)
    await page.reload()
    await expect(page.getByRole('link', { name: 'Groceries' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.screenshot({ path: `test-results/shots/list-${size.name}.png`, fullPage: true })

    await page.getByRole('link', { name: 'Groceries' }).click()
    await expect(titleField(page)).toHaveValue('Groceries')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.screenshot({ path: `test-results/shots/editor-${size.name}.png` })

    const toolbar = page.getByRole('toolbar', { name: 'Formatting' })
    const box = await toolbar.boundingBox()
    expect(box!.height).toBeLessThan(60)
    if (size.name === 'mobile') {
      await page.getByRole('button', { name: 'More formatting' }).click()
      await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
      await page.screenshot({ path: `test-results/shots/editor-more-${size.name}.png` })
    }
  })
}
