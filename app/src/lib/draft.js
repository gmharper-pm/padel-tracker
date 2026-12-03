// The Log match form (spec, Screens: Log match; Matches). A "draft" is what the form holds while typing:
// numbers as text, players as names. draftToMatch turns it into a saved match (format.js) plus names,
// and saveMatch puts it into the app's data, reusing or adding players by name.
import { checkMatch } from './match.js'
import { currentLevel } from './level.js'
import { ensurePlayer, cleanName, sameName, newId } from './players.js'

export const ROLES = ['partner', 'opp1', 'opp2']
const text = (v) => (v === null || v === undefined ? '' : String(v))
const emptySets = () => [[null, null], [null, null], [null, null]]

// A new match: today, my level and reliability filled in from my current level (spec: "for me to correct").
// Other players' old levels are never filled in: they will likely have changed.
export function emptyDraft(state, today) {
  const cur = currentLevel(state.matches)
  const last = [...state.matches].sort((a, b) => b.date.localeCompare(a.date) || (b.savedAt || '').localeCompare(a.savedAt || ''))[0]
  return {
    id: null,
    date: today,
    clubId: last?.clubId ?? null, // usually the same club as last time
    side: null,
    sets: emptySets(),
    me: { level: text(cur?.level), reliability: text(cur?.reliability) },
    partner: { name: '', level: '', reliability: '' },
    opp1: { name: '', level: '', reliability: '' },
    opp2: { name: '', level: '', reliability: '' },
    levelAfter: '',
    strengths: [],
    toImprove: [],
    focus: { shot: '', rating: null },
    notes: '',
  }
}

// Opening a saved match to edit it.
export function draftFromMatch(match, players) {
  const name = (id) => players.find((p) => p.id === id)?.name || ''
  const sets = emptySets()
  match.sets.forEach((s, i) => (sets[i] = [...s]))
  const person = (p) => ({ name: name(p?.playerId), level: text(p?.level), reliability: text(p?.reliability) })
  return {
    id: match.id,
    savedAt: match.savedAt,
    source: match.source,
    date: match.date,
    clubId: match.clubId,
    side: match.side,
    sets,
    me: { level: text(match.me?.level), reliability: text(match.me?.reliability) },
    partner: person(match.partner),
    opp1: person(match.opp1),
    opp2: person(match.opp2),
    levelAfter: text(match.levelAfter),
    strengths: [...(match.strengths || [])],
    toImprove: [...(match.toImprove || [])],
    focus: { shot: match.focus?.shot || '', rating: match.focus?.rating ?? null },
    notes: match.notes || '',
  }
}

// "5,22" (Spanish keyboard) and "5.22" both work. Blank → null; not a number → NaN.
const toNumber = (s) => {
  const t = String(s ?? '').trim().replace(',', '.')
  return t === '' ? null : Number(t)
}
const LABEL = { me: 'Your', partner: 'Partner’s', opp1: 'Opponent 1’s', opp2: 'Opponent 2’s' }

// Returns { match, names, problems }. `match` is complete enough to work out result and strengths
// live even while there are problems; only save it when problems is empty.
export function draftToMatch(draft) {
  const problems = []
  const sets = []
  draft.sets.forEach(([a, b], i) => {
    if (a === null && b === null) return
    if (a === null || b === null) problems.push(`Set ${i + 1} needs both scores.`)
    else sets.push([a, b])
  })

  const person = (key) => {
    const p = draft[key]
    const level = toNumber(p.level)
    const reliability = toNumber(p.reliability)
    if (Number.isNaN(level) || (level !== null && (level < 0 || level > 7))) problems.push(`${LABEL[key]} level must be 0–7.`)
    if (Number.isNaN(reliability) || (reliability !== null && (reliability < 0 || reliability > 100))) {
      problems.push(`${LABEL[key]} reliability must be 0–100%.`)
    }
    const ok = (v) => (Number.isNaN(v) ? null : v)
    return { level: ok(level), reliability: ok(reliability) }
  }

  const levelAfter = toNumber(draft.levelAfter)
  if (Number.isNaN(levelAfter) || (levelAfter !== null && (levelAfter < 0 || levelAfter > 7))) problems.push('Level after must be 0–7.')

  const names = Object.fromEntries(ROLES.map((r) => [r, cleanName(draft[r].name || '')]))
  const filled = ROLES.map((r) => names[r]).filter(Boolean)
  if (filled.some((n, i) => filled.findIndex((m) => sameName(m, n)) !== i)) problems.push('The same name is in the match twice.')

  const match = {
    id: draft.id,
    date: draft.date,
    savedAt: draft.savedAt,
    clubId: draft.clubId,
    side: draft.side,
    sets,
    me: person('me'),
    partner: { playerId: null, ...person('partner') },
    opp1: { playerId: null, ...person('opp1') },
    opp2: { playerId: null, ...person('opp2') },
    levelAfter: Number.isNaN(levelAfter) ? null : levelAfter,
    strengths: draft.strengths,
    toImprove: draft.toImprove,
    focus: draft.focus.shot ? { shot: draft.focus.shot, rating: draft.focus.rating } : null,
    notes: draft.notes.trim(),
    source: draft.source || 'manual',
  }
  return { match, names, problems: [...checkMatch(match), ...problems] }
}

// Players nobody played in any match (left by an edit, a delete or a typo) are dropped.
function dropUnused(players, matches) {
  const used = new Set(matches.flatMap((m) => ROLES.map((r) => m[r]?.playerId)))
  return players.filter((p) => used.has(p.id))
}

// Adds a new match or replaces the one with the same id. Names are reused (any capitals) or added.
export function saveMatch(state, match, names, now = new Date()) {
  let players = state.players
  const m = { ...match }
  for (const r of ROLES) {
    const res = ensurePlayer(players, names[r])
    players = res.players
    m[r] = { ...m[r], playerId: res.id }
  }
  const isNew = !m.id
  if (isNew) {
    m.id = newId('m')
    m.savedAt = now.toISOString()
  }
  const matches = isNew ? [...state.matches, m] : state.matches.map((x) => (x.id === m.id ? m : x))
  return { state: { ...state, matches, players: dropUnused(players, matches) }, match: m }
}

export function deleteMatch(state, id) {
  const matches = state.matches.filter((m) => m.id !== id)
  return { ...state, matches, players: dropUnused(state.players, matches) }
}

// Only the level after changes (filling it in on the Matches list a day later).
export function setLevelAfter(state, id, value) {
  const v = toNumber(value)
  if (Number.isNaN(v) || (v !== null && (v < 0 || v > 7))) return { ok: false, error: 'Level after must be 0–7.' }
  return { ok: true, state: { ...state, matches: state.matches.map((m) => (m.id === id ? { ...m, levelAfter: v } : m)) } }
}

// "+ New club": name and indoor/outdoor, once. Returns { ok, state, club } or { ok: false, error }.
export function addClub(state, name, indoor) {
  const clean = cleanName(name || '')
  if (!clean) return { ok: false, error: 'Give the club a name.' }
  if (typeof indoor !== 'boolean') return { ok: false, error: 'Pick indoor or outdoor.' }
  if (state.clubs.some((c) => sameName(c.name, clean))) return { ok: false, error: `“${clean}” is already in the list.` }
  const club = { id: newId('c'), name: clean, indoor }
  return { ok: true, state: { ...state, clubs: [...state.clubs, club] }, club }
}

// "6-4 3-6 7-5"
export const scoreText = (sets) => sets.map(([a, b]) => `${a}-${b}`).join(' ')
