import { expect, test, type Page } from '@playwright/test'

const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })

async function setup(page: Page, layout: string) {
  await page.addInitScript((l) => {
    if (!localStorage.getItem('notso-layout')) localStorage.setItem('notso-layout', l)
  }, layout)
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  for (const [title, text] of [['Groceries', 'eggs and oat milk'], ['Milk run', 'buy bread'], ['Zebra facts', 'stripes']]) {
    await page.request.post('/api/notes', { data: { title, content: doc(text) } })
  }
  await page.reload()
}
const box = (page: Page) => page.getByRole('searchbox', { name: 'Search notes' })

test('search finds notes by every word, highlights the match and says how many', async ({ page }) => {
  await setup(page, 'cards')
  await expect(page.locator('article')).toHaveCount(3)

  await box(page).fill('milk eggs')
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Groceries' })).toBeVisible()
  await expect(page.getByText('1 result for “milk eggs”')).toBeVisible()
  await expect(page.locator('article mark')).toHaveText(['eggs', 'milk'])
  await expect(page).toHaveURL(/q=milk(\+|%20)eggs/)

  await box(page).fill('milk')
  await expect(page.locator('article')).toHaveCount(2)
  await expect(page.getByText('2 results for “milk”')).toBeVisible()

  await box(page).fill('nothing matches this')
  await expect(page.getByRole('heading', { name: 'No matching notes' })).toBeVisible()

  await page.getByRole('button', { name: 'Clear search' }).first().click()
  await expect(page.locator('article')).toHaveCount(3)
  await expect(page).not.toHaveURL(/q=/)
})

test('slash and Ctrl K focus the search, Escape clears it', async ({ page }) => {
  await setup(page, 'cards')
  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.press('/')
  await expect(box(page)).toBeFocused()
  await box(page).fill('zebra')
  await page.keyboard.press('Escape')
  await expect(box(page)).toHaveValue('')
  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.press('Control+k')
  await expect(box(page)).toBeFocused()
})

test('Enter opens the top result immediately, in a sheet', async ({ page }) => {
  await setup(page, 'cards')
  await box(page).fill('bread')
  await box(page).press('Enter')
  await expect(page.getByRole('dialog').getByLabel('Note title')).toHaveValue('Milk run')
})

test('Enter selects the top result beside the list in Split', async ({ page }) => {
  await setup(page, 'split')
  await box(page).fill('stripes')
  await box(page).press('Enter')
  await expect(page.getByRole('region', { name: 'Note editor' }).getByLabel('Note title')).toHaveValue('Zebra facts')
  await expect(page.getByRole('link', { name: 'Groceries' })).toBeHidden()
})

test('a search shows where in a long note the match is', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('notso-layout', 'cards'))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.request.post('/api/notes', { data: { title: 'Long', content: doc(`${'filler words '.repeat(40)}the needle is hidden deep inside`) } })
  await page.reload()
  await box(page).fill('needle')
  await expect(page.locator('article p')).toContainText('needle')
  await expect(page.locator('article p')).toContainText('…')
})
