import { test, expect } from '@playwright/test'

// Step 2's frame: opens on the Dashboard, tabs switch screens, Settings is in the menu.
test('opens on the Dashboard; tabs and menu go to each screen', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Padel tracker')
  await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('No matches yet.')).toBeVisible()

  await page.getByRole('tab', { name: 'Log match' }).click()
  await expect(page.getByRole('heading', { name: 'Log match' })).toBeVisible()

  await page.getByRole('tab', { name: 'Matches' }).click()
  await expect(page.getByRole('heading', { name: 'Matches' })).toBeVisible()

  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  for (const name of ['Dashboard', 'Log match', 'Matches']) {
    await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'false')
  }
})

// The selected tab is lime (DESIGN.md), the page navy, numbers in Barlow Condensed.
test('uses the DESIGN.md look', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(11, 22, 32)')
  await expect(page.getByRole('tab', { name: 'Dashboard' })).toHaveCSS('color', 'rgb(215, 255, 30)')
  await expect(page.getByRole('heading', { name: 'Padel tracker' })).toHaveCSS('font-family', /Barlow Condensed/)
})
