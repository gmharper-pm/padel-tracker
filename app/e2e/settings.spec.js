import { test, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { logNov15, tapSet, clearData, openSettings } from './helpers.js'

// Build plan, Testing: browser tests 6 and 7 (Settings, backup and restore).

const practiceFile = fileURLToPath(new URL('../../test-data/practice-backup.json', import.meta.url))

test.beforeEach(async ({ page }) => clearData(page))

test('6. gap 0.25 → 0.2 moves 15 Nov opponents to stronger without re-saving; rename and merge a player', async ({ page }) => {
  await logNov15(page)
  await page.getByRole('button', { name: 'Save match' }).click()
  // A second match with "luis b" as partner, to merge into Luis.
  await page.getByRole('group', { name: 'My side' }).getByRole('button', { name: 'Left' }).click()
  await tapSet(page, 1, 6, 3)
  await page.getByLabel('Partner name').fill('luis b')
  await page.getByRole('button', { name: 'Save match' }).click()

  await openSettings(page)
  await page.getByLabel('Level gap').fill('0.2')
  await page.getByLabel('Level gap').press('Enter')

  await page.getByRole('tab', { name: 'Matches' }).click()
  await page.getByRole('button', { name: 'Open match 15 Nov 2026' }).click()
  await expect(page.getByTestId('live-opponents')).toContainText('Stronger')

  // Rename Matej.
  await openSettings(page)
  const matej = page.getByTestId('player-row').filter({ hasText: /^Matej/ })
  await matej.getByRole('button', { name: 'Rename' }).click()
  await page.getByLabel('New name for Matej').fill('Matej P')
  await page.getByLabel('New name for Matej').press('Enter')
  await expect(page.getByTestId('player-row').filter({ hasText: /^Matej P/ })).toContainText('partner 1×')

  // Merging Ana into Matej P is blocked: they played in the same match, which is listed.
  const ana = page.getByTestId('player-row').filter({ hasText: /^Ana/ })
  await ana.getByRole('button', { name: 'Merge' }).click()
  await page.getByLabel('Merge Ana into').selectOption({ label: 'Matej P' })
  await ana.getByRole('button', { name: 'Merge' }).click()
  await expect(ana.getByRole('alert')).toContainText('15 Nov 2026, 3-6 2-6')

  // Merging "luis b" into Luis works.
  const luisB = page.getByTestId('player-row').filter({ hasText: /^luis b/ })
  await luisB.getByRole('button', { name: 'Merge' }).click()
  await page.getByLabel('Merge luis b into').selectOption({ label: 'Luis' })
  await luisB.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByTestId('player-row')).toHaveCount(3)
  await expect(page.getByTestId('player-row').filter({ hasText: /^Luis/ })).toContainText('partner 1×, opponent 1×')
})

test('7. restore practice file; back up → delete all → restore → same data; reload keeps it', async ({ page }) => {
  await openSettings(page)

  // A bad file changes nothing.
  await page.getByLabel('Backup file').setInputFiles({ name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') })
  await expect(page.getByRole('alert')).toContainText('This backup file is damaged. Nothing was changed.')

  await page.getByLabel('Backup file').setInputFiles(practiceFile)
  await expect(page.getByRole('alertdialog')).toContainText('118 matches')
  await page.getByRole('button', { name: 'Replace' }).click()
  await expect(page.getByRole('status')).toContainText('Restored 118 matches')

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save a backup' }).click()
  const file = await (await download).path()
  await expect(page.getByText(/Last backup: \d+ \w+ \d{4}\./)).toBeVisible()

  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete all' }).click()
  await page.getByRole('tab', { name: 'Matches' }).click()
  await expect(page.getByText('No matches yet.')).toBeVisible()

  await openSettings(page)
  await page.getByLabel('Backup file').setInputFiles(file)
  await page.getByRole('button', { name: 'Replace' }).click()
  await page.reload()
  await page.getByRole('tab', { name: 'Matches' }).click()
  await expect(page.getByTestId('match-row')).toHaveCount(118)
})
