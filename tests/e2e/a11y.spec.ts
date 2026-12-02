import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })
const LAYOUTS = ['split', 'cards', 'bento', 'board', 'table', 'list']

for (const theme of ['light', 'dark'] as const) {
  test(`no serious accessibility violations in any layout (${theme})`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const notes: [string, string, string, boolean, string][] = [['Project plan', 'yellow', 'target', true, 'Roadmap and next steps'], ['Weekly goals', 'blue', 'flag', true, 'Top priorities this week'], ['Reading list', 'pink', 'book', false, 'Books to explore'], ['Trip ideas', 'green', 'plane', false, 'Places to visit'], ['Product ideas', 'purple', 'bulb', false, 'Small improvements'], ['Meeting notes', 'teal', 'notes', false, 'Key takeaways'], ['Plain note', 'default', 'none', false, 'Nothing special']]
    for (const [title, color, icon, isPinned, text] of notes) await page.request.post('/api/notes', { data: { title, color, icon, isPinned, content: doc(text) } })

    const problems: string[] = []
    for (const layout of LAYOUTS) {
      await page.evaluate((l) => localStorage.setItem('notso-layout', l), layout)
      await page.goto('/')
      const shown = await page.getByRole('link', { name: 'Project plan' }).first().waitFor({ timeout: 6000 }).then(() => true, () => false)
      if (!shown) {
        problems.push(layout + ': notes did not render')
        continue
      }
      await page.waitForTimeout(700)
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      for (const v of result.violations) {
        if (v.impact === 'serious' || v.impact === 'critical') problems.push(`${layout}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)
      }
    }
    expect(problems).toEqual([])
  })
}
