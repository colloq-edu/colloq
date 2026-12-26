import { expect, test } from '@playwright/test'
import { DEFAULT_ITEM_CONFIG, DEFAULT_SCORING_BY_PRESET } from '../../shared/trainers'
import { SETUP_TOKEN } from './fixture'

test('a full-width trainer and readable standings for 100 tasks in Russian', async ({ page, request }, info) => {
  const chapters = [
    '01 · Индексация, фильтры и колонки', '02 · Пропуски, типы, .str и даты',
    '03 · GroupBy: агрегаты и преобразования', '04 · Merge, concat, pivot и melt', '05 · Окна и временные ряды',
  ].map((title, i) => ({ id: 'ch' + i, title }))
  const items = Array.from({ length: 100 }, (_, i) => ({
    id: 'item' + i, itemId: 'item' + i, position: i, ordinalLabel: String(i + 1).padStart(2, '0'),
    chapterId: chapters[Math.floor(i / 20)].id, kind: 'expr', points: 10, difficulty: 1, forbidLoops: true,
    title: ['Выбор двух столбцов как DataFrame', 'Позиционный срез первых строк и колонок', 'Маска и фильтрация строк'][i % 3],
    mine: i === 0 ? { solved: true, points: { freeRunsLeft: null }, earnedPoints: 10, bestSolveMs: 385500, wrongSubmits: 3 } : null,
  }))
  const view = {
    trainer: { title: 'Pandas 100', slug: 'practice', preset: 'trainer', scoring: DEFAULT_SCORING_BY_PRESET.trainer, environment: 'base', chapters },
    now: Date.now(), entrants: 14, maxPoints: 1000, items, chapters,
    mine: { joined: true, place: 14, totalPoints: 10, solvedCount: 1 },
  }
  const detail = { ...items[0], prompt: 'Из таблицы df выберите столбцы user_id и revenue в виде DataFrame.', attempts: [],
    config: { ...DEFAULT_ITEM_CONFIG, starterCode: 'df[["user_id", "revenue"]]', setupCode: 'df = pd.DataFrame({"user_id": [1, 2], "city": ["MSK", "SPB"], "revenue": [150, 300]})' } }
  const rows = Array.from({ length: 14 }, (_, i) => {
    const solvedCount = i === 13 ? 1 : 36 - i * 2
    return {
      entrantId: 'user' + i, place: i + 1, isMe: i === 13, solvedCount, totalPoints: solvedCount * 10,
      name: i === 0 ? 'student.long.name@example.org' : '@student' + (i + 1),
      effectiveTimeMs: 10525000, wrongSubmits: 3, runsUsed: 51,
      cells: items.map((_, j) => ({ solved: j < solvedCount, earnedPoints: j < solvedCount ? 10 : 0 })),
    }
  })
  await page.route('**/api/k/trainers/practice', route => route.fulfill({ json: view }))
  await page.route('**/api/k/trainers/practice/items/item0', route => route.fulfill({ json: detail }))
  await page.route('**/api/k/trainers/practice/leaderboard', route => route.fulfill({ json: { ...view, rows } }))
  expect((await request.post('/api/admin/signin/token', { data: { token: SETUP_TOKEN } })).ok()).toBe(true)
  const settings = '/api/admin/instance/settings'
  expect((await request.patch(settings, { data: { language: 'ru' } })).ok()).toBe(true)
  try {
    await page.goto('/t/practice')
    const screen = page.locator('.trainer-screen')
    await expect(page.locator('textarea').first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const fit = async () => expect(await screen.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    for (const width of [1728, 2560, 1280, 1024, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 950 })
      if (width === 1728 || width === 375) await page.screenshot({ path: info.outputPath('tasks-' + width + '.png') })
      await fit()
      if (width >= 1280) {
        expect((await page.locator('.task-list').boundingBox())!.x).toBe(0)
        const panel = (await page.locator('.progress-panel').boundingBox())!
        expect(panel.x + panel.width).toBeCloseTo(width, 0)
      }
    }
    await page.goto('/t/practice/leaderboard')
    const table = page.getByRole('table')
    await expect(table.getByText('МЕСТО')).toBeVisible()
    const scroll = table.locator('..')
    for (const width of [1728, 1440, 1280, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 950 })
      if ([1728, 1440, 375].includes(width)) await page.screenshot({ path: info.outputPath('board-' + width + '.png') })
      await fit()
      expect(await table.locator('thead tr').evaluate(el => el.clientHeight)).toBeLessThan(100)
      const row = table.locator('tbody tr').first()
      await expect(row.getByText('2:55:25')).toBeVisible()
      for (const i of [0, 3, 4]) {
        const height = await row.locator('td').nth(i).evaluate(el => {
          const range = document.createRange()
          range.selectNodeContents(el)
          return range.getBoundingClientRect().height
        })
        expect(height).toBeLessThan(32)
      }
      if (width >= 1440) expect(await scroll.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    }
    await table.getByRole('button').first().click()
    await expect(table.locator('th')).toHaveCount(26)
    await page.getByRole('combobox').selectOption('all')
    await expect(table.locator('th')).toHaveCount(106)
    await scroll.evaluate(el => { el.scrollLeft = el.scrollWidth })
    await expect(table.locator('tbody tr').first().locator('td').nth(1)).toBeInViewport()
    await expect(table.locator('th').last()).toBeInViewport()
    await page.goto('/t/practice/leaderboard/screen')
    await expect(table).toBeVisible()
    await fit()
    await page.setViewportSize({ width: 1920, height: 1080 })
    await expect(table.locator('th')).toHaveCount(11)
    expect(await scroll.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  } finally {
    await request.patch(settings, { data: { language: 'en' } })
  }
})
