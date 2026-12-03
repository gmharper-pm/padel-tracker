// Shared steps for the browser tests.

export const tapSet = async (page, i, mine, theirs) => {
  await page.getByRole('group', { name: `Set ${i} my games` }).getByRole('button', { name: String(mine), exact: true }).click()
  await page.getByRole('group', { name: `Set ${i} their games` }).getByRole('button', { name: String(theirs), exact: true }).click()
}
export const fillPerson = async (page, who, { name, level, rel }) => {
  if (name) await page.getByLabel(`${who} name`).fill(name)
  await page.getByLabel(`${who} level`).fill(level)
  await page.getByLabel(`${who} reliability`).fill(rel)
}

export const logNov15 = async (page) => {
  await page.getByRole('tab', { name: 'Log match' }).click()
  await page.getByLabel('Date').fill('2026-11-15')
  await page.getByRole('group', { name: 'My side' }).getByRole('button', { name: 'Right' }).click()
  await tapSet(page, 1, 3, 6)
  await tapSet(page, 2, 2, 6)
  await fillPerson(page, 'Me', { level: '5.22', rel: '94' })
  await fillPerson(page, 'Partner', { name: 'Matej', level: '5.1', rel: '70' })
  await fillPerson(page, 'Opponent 1', { name: 'Ana', level: '5.1', rel: '92' })
  await fillPerson(page, 'Opponent 2', { name: 'Luis', level: '5.7', rel: '95' })
}

export const clearData = async (page) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
}

export const openSettings = async (page) => {
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
}

export const practiceFile = new URL('../../test-data/practice-backup.json', import.meta.url).pathname

export const restorePractice = async (page) => {
  await openSettings(page)
  await page.getByLabel('Backup file').setInputFiles(decodeURIComponent(practiceFile))
  await page.getByRole('button', { name: 'Replace' }).click()
}
