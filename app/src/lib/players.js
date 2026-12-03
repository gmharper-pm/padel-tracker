// Players (spec, Rules: Players; Settings): unique names, capitals don't matter.
// Matches point to a player id, so renaming changes one record and merging repoints ids.

const ROLES = ['partner', 'opp1', 'opp2']
export const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const cleanName = (name) => name.trim().replace(/\s+/g, ' ')

export function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

// How often each player was my partner and my opponent: Map id → { partner, opponent }.
export function playerCounts(matches) {
  const c = new Map()
  const bump = (id, key) => {
    if (!id) return
    const e = c.get(id) || { partner: 0, opponent: 0 }
    e[key]++
    c.set(id, e)
  }
  for (const m of matches) {
    bump(m.partner?.playerId, 'partner')
    bump(m.opp1?.playerId, 'opponent')
    bump(m.opp2?.playerId, 'opponent')
  }
  return c
}

// Names matching what I've typed, with counts: "Matej: partner 3×, opponent 1×".
// Names starting with the text come first, then most-played. Empty text shows nobody.
export function searchPlayers(players, matches, text, limit = 6) {
  const q = text.trim().toLowerCase()
  if (!q) return []
  const counts = playerCounts(matches)
  return players
    .filter((p) => p.name.toLowerCase().includes(q))
    .map((p) => ({ ...p, ...(counts.get(p.id) || { partner: 0, opponent: 0 }) }))
    .sort((a, b) =>
      Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)) ||
      b.partner + b.opponent - (a.partner + a.opponent) ||
      a.name.localeCompare(b.name))
    .slice(0, limit)
}

export const findByName = (players, name) => players.find((p) => sameName(p.name, name)) || null

// Typing a name: reuse the player with that name (any capitals), or add a new one.
// Returns { players, id }; players is a new list only if someone was added. Blank name → id null.
export function ensurePlayer(players, name) {
  const clean = cleanName(name || '')
  if (!clean) return { players, id: null }
  const found = findByName(players, clean)
  if (found) return { players, id: found.id }
  const p = { id: newId('p'), name: clean }
  return { players: [...players, p], id: p.id }
}

// Returns { ok, players } or { ok: false, error }.
export function renamePlayer(players, id, newName) {
  const clean = cleanName(newName || '')
  if (!clean) return { ok: false, error: 'A name can’t be blank.' }
  const taken = players.find((p) => p.id !== id && sameName(p.name, clean))
  if (taken) return { ok: false, error: `“${taken.name}” already exists. Merge them instead.` }
  return { ok: true, players: players.map((p) => (p.id === id ? { ...p, name: clean } : p)) }
}

// Merge one player into another: every match that had `fromId` now has `intoId`, and `fromId` is removed.
// Blocked if that would put the same person twice in one match; those matches are returned.
export function mergePlayers(state, fromId, intoId) {
  if (fromId === intoId) return { ok: false, error: 'Pick two different players.', clashes: [] }
  const clashes = state.matches.filter((m) => {
    const ids = ROLES.map((r) => m[r]?.playerId)
    return ids.includes(fromId) && ids.includes(intoId)
  })
  if (clashes.length) {
    return { ok: false, error: 'They played in the same match, so they can’t be the same person.', clashes }
  }
  const matches = state.matches.map((m) => {
    if (!ROLES.some((r) => m[r]?.playerId === fromId)) return m
    const copy = { ...m }
    for (const r of ROLES) if (m[r]?.playerId === fromId) copy[r] = { ...m[r], playerId: intoId }
    return copy
  })
  return { ok: true, state: { ...state, matches, players: state.players.filter((p) => p.id !== fromId) } }
}
