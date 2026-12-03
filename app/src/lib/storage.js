// Saving in the browser, and the backup file. Only what I type is stored (see format.js);
// everything else is worked out when needed.
import { VERSION, DEFAULT_SETTINGS, checkBackup } from './format.js'
import { todayKey } from './lenses.js'

export const STORAGE_KEY = 'padelTracker.v1'

export const emptyState = () => ({ version: VERSION, settings: { ...DEFAULT_SETTINGS }, clubs: [], players: [], matches: [] })

// Upgrades older data to the current version. Nothing to do yet at version 1, except filling in
// settings that a file might not have.
function migrate(data) {
  return {
    version: VERSION,
    settings: { ...DEFAULT_SETTINGS, ...data.settings },
    clubs: data.clubs,
    players: data.players,
    matches: data.matches,
  }
}

// Reads saved data. Returns { state, error }: an empty state on first visit, and on damaged data
// an empty state plus an error (the damaged text is left in storage, untouched).
export function load(storage = globalThis.localStorage) {
  let text
  try {
    text = storage.getItem(STORAGE_KEY)
  } catch {
    return { state: emptyState(), error: 'The browser won’t let the app read its saved data.' }
  }
  if (!text) return { state: emptyState(), error: null }
  const parsed = parse(text)
  return parsed.ok ? { state: parsed.state, error: null } : { state: emptyState(), error: `Saved data couldn’t be read: ${parsed.error}` }
}

export function save(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, serialize(state))
    return true
  } catch {
    return false
  }
}

export function serialize(state, savedAt = new Date().toISOString()) {
  const { settings, clubs, players, matches } = state
  return JSON.stringify({ version: VERSION, savedAt, settings, clubs, players, matches }, null, 2)
}

// Checks a backup file's text. Returns { ok: true, state, summary } or { ok: false, error, problems }.
// Never touches the current data: Restore shows the summary, asks, then replaces.
export function parse(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, error: 'This isn’t a backup file.', problems: [] }
  }
  if (data && typeof data.version === 'number' && data.version > VERSION) {
    return { ok: false, error: 'This backup is from a newer version of the app.', problems: [] }
  }
  const problems = checkBackup(data)
  if (problems.length) return { ok: false, error: 'This backup file is damaged.', problems }
  const state = migrate(data)
  // The data now matches a file: if the file doesn't say when its data was last backed up, it's this file.
  if (!state.settings.lastBackupAt) state.settings.lastBackupAt = data.savedAt || null
  return { ok: true, state, summary: summarize(state) }
}

// "118 matches, 3 Dec 2025 to 27 Nov 2026" for the Restore confirm.
export function summarize(state) {
  const dates = state.matches.map((m) => m.date).sort()
  return { matches: dates.length, from: dates[0] || null, to: dates.at(-1) || null, players: state.players.length, clubs: state.clubs.length }
}

// Save a backup: the file to download, and the state with "last backup" set to now.
export function makeBackup(state, now = new Date()) {
  const at = now.toISOString()
  const next = { ...state, settings: { ...state.settings, lastBackupAt: at } }
  return { state: next, fileName: `padel-tracker-backup-${todayKey(now)}.json`, text: serialize(next, at) + '\n' }
}

// Ask the browser not to clear this site's data when space runs low. Harmless if refused.
export function askToKeepData() {
  try {
    globalThis.navigator?.storage?.persist?.()
  } catch {
    // not supported: the backup nudge is the safety net
  }
}
