import { test, expect } from '@playwright/test'
import { tapSet, logNov15 } from './helpers.js'

// Build plan, Testing: browser tests 1–4 (Log match and Matches).

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('1. logs the 15 Nov match with taps: loss, 29%, opponents same, partner same before saving', async ({ page }) => {
  await logNov15(page)
  await expect(page.getByTestId('live-result')).toHaveText('Loss')
  await expect(page.getByTestId('live-share')).toHaveText('29%')
  await expect(page.getByTestId('live-opponents')).toContainText('Same')
  await expect(page.getByTestId('live-partner')).toContainText('Same')

  await page.getByRole('button', { name: 'Save match' }).click()
  await expect(page.getByRole('status')).toContainText('Saved: Loss 3-6 2-6 on 15 Nov 2026')
  // The next match starts from my current level; nobody else's.
  await expect(page.getByLabel('Me level')).toHaveValue('5.22')
  await expect(page.getByLabel('Partner level')).toHaveValue('')

  // Saved in the browser: still there after a reload.
  await page.reload()
  await page.getByRole('tab', { name: 'Matches' }).click()
  await expect(page.getByTestId('match-row')).toHaveCount(1)
  await expect(page.getByTestId('match-row')).toContainText('Matej')
  await expect(page.getByTestId('match-row')).toContainText('Ana · Luis')
})

test('2. saves with only date, side and 6-3 6-4: win, 63%, opponents unsure', async ({ page }) => {
  await page.getByRole('tab', { name: 'Log match' }).click()
  await page.getByRole('button', { name: 'Save match' }).click()
  await expect(page.getByRole('alert')).toContainText('Pick your side.')

  await page.getByRole('group', { name: 'My side' }).getByRole('button', { name: 'Left' }).click()
  await tapSet(page, 1, 6, 3)
  await tapSet(page, 2, 6, 4)
  await expect(page.getByTestId('live-result')).toHaveText('Win')
  await expect(page.getByTestId('live-share')).toHaveText('63%')
  await expect(page.getByTestId('live-opponents')).toContainText('Unsure')
  await page.getByRole('button', { name: 'Save match' }).click()
  await expect(page.getByRole('status')).toContainText('Saved: Win 6-3 6-4')
})

test('3. typing "mat" offers existing names with counts; picking one does not fill in old levels', async ({ page }) => {
  await logNov15(page)
  await page.getByRole('button', { name: 'Save match' }).click()

  await page.getByLabel('Opponent 1 name').fill('mat')
  const option = page.getByRole('option', { name: /Matej/ })
  await expect(option).toContainText('partner 1×')
  await option.click()
  await expect(page.getByLabel('Opponent 1 name')).toHaveValue('Matej')
  await expect(page.getByLabel('Opponent 1 level')).toHaveValue('')
  await expect(page.getByLabel('Opponent 1 reliability')).toHaveValue('')
})

test('4. Matches: edit a score, fill in level after, delete with confirm', async ({ page }) => {
  await logNov15(page)
  await page.getByRole('button', { name: 'Save match' }).click()
  await page.getByRole('button', { name: 'See matches' }).click()

  // Level after, right in the list.
  await page.getByLabel('Level after 15 Nov 2026').fill('5.19')
  await page.getByLabel('Level after 15 Nov 2026').press('Enter')
  const row = page.getByTestId('match-row')
  await expect(row).toContainText('5.19')
  await expect(row).toContainText('▼ −0.03')

  // Edit the score: set 2 becomes 6-2, so 1 set each = tie.
  await page.getByRole('button', { name: 'Open match 15 Nov 2026' }).click()
  await page.getByRole('group', { name: 'Set 2 my games' }).getByRole('button', { name: '6', exact: true }).click()
  await page.getByRole('group', { name: 'Set 2 their games' }).getByRole('button', { name: '2', exact: true }).click()
  await expect(page.getByTestId('live-result')).toHaveText('Tie')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(row).toContainText('3-6 6-2')

  // Delete, after "are you sure?".
  await page.getByRole('button', { name: 'Open match 15 Nov 2026' }).click()
  await page.getByRole('button', { name: 'Delete match' }).click()
  await page.getByRole('button', { name: 'Keep it' }).click()
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible()
  await page.getByRole('button', { name: 'Delete match' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No matches yet.')).toBeVisible()
})

test('+ New club asks indoor or outdoor once, then fills it in', async ({ page }) => {
  await page.getByRole('tab', { name: 'Log match' }).click()
  await page.getByLabel('Club', { exact: true }).selectOption('+new')
  await page.getByLabel('New club name').fill('Pluspadel Indoor')
  await page.getByRole('group', { name: 'Indoor or outdoor' }).getByRole('button', { name: 'Indoor' }).click()
  await page.getByRole('button', { name: 'Add club' }).click()
  await expect(page.getByLabel('Club', { exact: true })).toHaveValue(/c_/)
  await expect(page.getByText('Indoor', { exact: true })).toBeVisible()
})
