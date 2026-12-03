// Settings (spec, Screens: Settings): the rule numbers and clubs. Players are in players.js,
// backup and restore in storage.js. Each change returns { ok, state } or { ok: false, error }.
import { cleanName, sameName } from './players.js'

// The three rule numbers that can be changed, with what they accept.
export const RULES = [
  { key: 'levelGap', label: 'Level gap', help: 'A gap above this is stronger or weaker.', min: 0, max: 2, step: 0.01, integer: false },
  { key: 'minReliability', label: 'Reliability', help: 'Under this %, strength is unsure.', min: 0, max: 100, step: 1, integer: true, unit: '%' },
  { key: 'minMatches', label: 'Few matches', help: 'Lens groups with fewer matches are greyed out.', min: 1, max: 1000, step: 1, integer: true },
]

export function setRule(state, key, text) {
  const rule = RULES.find((r) => r.key === key)
  const v = Number(String(text ?? '').trim().replace(',', '.'))
  if (!rule || String(text ?? '').trim() === '' || Number.isNaN(v) || v < rule.min || v > rule.max || (rule.integer && !Number.isInteger(v))) {
    return { ok: false, error: `${rule?.label ?? key} must be ${rule?.integer ? 'a whole number ' : ''}from ${rule?.min} to ${rule?.max}.` }
  }
  return { ok: true, state: { ...state, settings: { ...state.settings, [key]: v } } }
}

export function renameClub(state, id, name) {
  const clean = cleanName(name || '')
  if (!clean) return { ok: false, error: 'A club needs a name.' }
  if (state.clubs.some((c) => c.id !== id && sameName(c.name, clean))) return { ok: false, error: `“${clean}” is already in the list.` }
  return { ok: true, state: { ...state, clubs: state.clubs.map((c) => (c.id === id ? { ...c, name: clean } : c)) } }
}

export function setClubIndoor(state, id, indoor) {
  return { ok: true, state: { ...state, clubs: state.clubs.map((c) => (c.id === id ? { ...c, indoor } : c)) } }
}

// Only a club no match uses can be removed.
export function deleteClub(state, id) {
  const used = state.matches.filter((m) => m.clubId === id).length
  if (used) return { ok: false, error: `Used in ${used} match${used === 1 ? '' : 'es'}, so it stays.` }
  return { ok: true, state: { ...state, clubs: state.clubs.filter((c) => c.id !== id) } }
}

// Matches per club, for the clubs list.
export function clubCounts(matches) {
  const c = new Map()
  for (const m of matches) if (m.clubId) c.set(m.clubId, (c.get(m.clubId) || 0) + 1)
  return c
}
