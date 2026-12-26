import { expect, test } from '@playwright/test'
import { DEFAULT_ITEM_CONFIG, DEFAULT_SCORING_BY_PRESET } from '../../shared/trainers'
import { SETUP_TOKEN } from './fixture'

test('both MCP transports stay within the dialog, including on a short phone', async ({ page }) => {
  const login = await page.request.post('/api/admin/signin/token', { data: { token: SETUP_TOKEN } })
  expect(login.ok()).toBe(true)
  await page.route('**/api/admin/mcp/config', route => route.fulfill({ json: {
    endpointUrl: 'https://example.test/api/mcp', serverUrl: 'https://example.test',
    token: 'fixture', maskedToken: '••••', teacher: { name: 'Teacher' }, loopback: false,
  } }))
  await page.goto('/admin/trainers')
  await page.getByRole('button', { name: 'Connect MCP' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('pre').first()).toBeVisible()
  for (const [width, height] of [[1440, 900], [320, 568], [740, 360]]) {
    await page.setViewportSize({ width, height })
    for (const name of [/CLI/, /HTTP/]) {
      const tab = dialog.getByRole('tab', { name })
      await tab.click()
      await expect(tab).toHaveAttribute('aria-selected', 'true')
      const card = dialog.locator('.dialog-card')
      expect(await card.evaluate(el => {
        const box = el.getBoundingClientRect()
        return el.scrollWidth <= el.clientWidth && [...el.querySelectorAll('[role="tab"]')].every(button => {
          const { left, right } = button.getBoundingClientRect()
          return left >= box.left && right <= box.right
        })
      })).toBe(true)
    }
  }
})

test('quiz entry uses the laptop width and stacks on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/q')
  const heading = page.getByRole('heading', { level: 1 })
  const form = page.locator('form')
  await expect(form).toBeVisible()
  const title = (await heading.boundingBox())!
  expect((await form.boundingBox())!.x).toBeGreaterThanOrEqual(title.x + title.width)
  await page.setViewportSize({ width: 320, height: 568 })
  const narrow = (await heading.boundingBox())!
  expect((await form.boundingBox())!.y).toBeGreaterThanOrEqual(narrow.y + narrow.height)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('a blank numeric answer does not spend an attempt, zero is a valid answer', async ({ page }) => {
  const item = { id: 'item1', position: 0, ordinalLabel: '1', kind: 'number', title: 'Sum', points: 10, difficulty: 1 }
  const view = {
    trainer: { title: 'Practice', preset: 'trainer', scoring: DEFAULT_SCORING_BY_PRESET.trainer, environment: 'base' },
    now: Date.now(), entrants: 1, maxPoints: 10, items: [item], chapters: [],
    mine: { joined: true, totalPoints: 0, solvedCount: 0 },
  }
  const detail = { ...item, prompt: 'Add −1 and 1.', attempts: [], config: DEFAULT_ITEM_CONFIG }
  await page.route('**/api/k/trainers/practice', route => route.fulfill({ json: view }))
  await page.route('**/api/k/trainers/practice/items/item1', route => route.fulfill({ json: detail }))
  const submissions: unknown[] = []
  await page.route('**/api/k/trainers/practice/items/item1/submit', route => {
    submissions.push(route.request().postDataJSON())
    return route.fulfill({ json: { item: detail, trainerView: view } })
  })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/t/practice')
  const submit = page.getByRole('button', { name: 'Submit', exact: true })
  await submit.click()
  await expect(page.getByText('Select or enter an answer in the expected format.')).toBeVisible()
  expect(submissions).toHaveLength(0)
  await page.getByRole('textbox', { name: 'Sum' }).fill('0')
  await submit.click()
  await expect.poll(() => submissions).toEqual([{ answer: { kind: 'number', value: 0 } }])
})
