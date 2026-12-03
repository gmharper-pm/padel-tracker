import { test, expect } from '@playwright/test'
import { clearData, restorePractice } from './helpers.js'

// Build plan, Testing: browser test 5, part 1 (step 6): overview and level chart.

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-02T12:00:00'))
  await clearData(page)
})

test('5a. practice file fills the overview and chart; time pills change both', async ({ page }) => {
  await restorePractice(page)
  await page.getByRole('tab', { name: 'Dashboard' }).click()

  await expect(page.getByTestId('current-level')).toHaveText(/^\d\.\d\d$/)
  await expect(page.getByTestId('last-5').getByRole('listitem')).toHaveCount(5)
  const allMarks = await page.getByTestId('chart-marks').textContent()
  await expect(page.getByLabel('Overview')).toContainText('118 matches')

  await page.getByRole('group', { name: 'Time filter' }).getByRole('button', { name: 'Last 3 months' }).click()
  await expect(page.getByLabel('Overview')).not.toContainText('118 matches')
  await expect(page.getByTestId('chart-marks')).not.toHaveText(allMarks)
  await expect(page.getByTestId('win-rate')).toHaveText(/^\d+%$/)

  // Hovering the line shows a match: date, result and score, pairs' levels, level change.
  const chart = page.locator('[data-slot="chart"]')
  const box = await chart.boundingBox()
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
  await expect(page.getByTestId('chart-tip')).toContainText('My pair')
  await expect(page.getByTestId('chart-tip')).toContainText('Level change')
})

test('5b. lenses, weaker-partner-on-the-left line, shots and focus are filled; the backup nudge clears', async ({ page }) => {
  await restorePractice(page)
  await page.getByRole('tab', { name: 'Dashboard' }).click()

  await expect(page.getByTestId('lens')).toHaveCount(4)
  await expect(page.getByRole('region', { name: 'By my side' }).getByTestId('left-out')).toHaveText('8 matches left out: no side (past matches).')
  await expect(page.locator('[data-testid="lens-row"][data-few]').first()).toHaveCSS('opacity', '0.4')
  await expect(page.getByTestId('weaker-left')).toContainText(/Weaker partner on the left: [−+]\d\.\d\d over \d+ matches; [−+]\d\.\d{3} per match vs [−+]\d\.\d{3} otherwise\./)
  await expect(page.getByRole('region', { name: 'Strengths' }).getByRole('listitem').first()).toBeVisible()
  await expect(page.getByRole('region', { name: 'Focus' }).getByRole('row')).not.toHaveCount(1)

  // Few-matches cut-off 20 → 10: fewer rows greyed.
  const greyed = await page.locator('[data-testid="lens-row"][data-few]').count()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await page.getByLabel('Few matches').fill('10')
  await page.getByLabel('Few matches').press('Enter')
  await page.getByRole('tab', { name: 'Dashboard' }).click()
  expect(await page.locator('[data-testid="lens-row"][data-few]').count()).toBeLessThan(greyed)

  await expect(page.getByTestId('backup-nudge')).toContainText('12 matches since your last backup')
  const download = page.waitForEvent('download')
  await page.getByTestId('backup-nudge').getByRole('button', { name: 'Save a backup' }).click()
  await download
  await expect(page.getByTestId('backup-nudge')).toHaveCount(0)
})
