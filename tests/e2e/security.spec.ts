import { expect, test } from '@playwright/test'

// The dev server cannot enforce the production CSP, so these run against a build (vite preview or a deployment).
test.skip(!process.env.E2E_BASE_URL, 'set E2E_BASE_URL to a production build to run the security checks')

const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'csp check' }] }] }

test('the app is served with a strict CSP and security headers', async ({ request }) => {
  const res = await request.get('/')
  const h = res.headers()
  expect(h['content-security-policy']).toContain("script-src 'self'")
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(h['content-security-policy']).not.toMatch(/script-src[^;]*unsafe-(inline|eval)/)
  expect(h['x-frame-options']).toBe('DENY')
  expect(h['x-content-type-options']).toBe('nosniff')
  expect(h['referrer-policy']).toBe('no-referrer')
  const api = await request.get('/api/health')
  expect(api.headers()['cache-control']).toBe('no-store')
  expect(api.headers()['x-frame-options']).toBe('DENY')
})

test('nothing the app does is blocked by the CSP', async ({ page }) => {
  const violations: string[] = []
  page.on('console', (m) => /content security policy|refused to/i.test(m.text()) && violations.push(m.text()))
  page.on('pageerror', (e) => violations.push(e.message))
  await page.addInitScript(() => localStorage.setItem('notso-layout', 'cards'))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.request.post('/api/notes', { data: { title: 'CSP', content: doc, color: 'blue', icon: 'bulb' } })
  await page.reload()

  await page.getByRole('button', { name: 'Take a note…' }).click()
  await page.keyboard.type('typed under csp')
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('link', { name: 'CSP' }).click()
  await page.locator('[role=dialog] [aria-label="Note content"]').click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Done' }).click()
  for (const layout of ['Bento', 'Board', 'Table', 'List', 'Split']) {
    await page.getByRole('button', { name: 'Layout' }).click()
    await page.getByRole('menuitem', { name: new RegExp(`^${layout}`) }).click()
    await page.waitForTimeout(700)
  }
  await page.getByRole('radio', { name: 'Dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(violations).toEqual([])
})
