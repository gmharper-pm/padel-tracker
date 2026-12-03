// Building the dashboard: the time filter, adding up groups of matches, the lenses, and goal 2's counts.
import { result, games, opponentStrength, partnerStrength, partnerSide, r2 } from './match.js'
import { sortMatches } from './level.js'
import { SHOTS } from '../data/shots.js'

export const TIME_RANGES = [
  { id: '3m', label: 'Last 3 months', months: 3 },
  { id: '6m', label: 'Last 6 months', months: 6 },
  { id: '12m', label: 'Last 12 months', months: 12 },
  { id: 'all', label: 'All', months: null },
]

// Today's date as "2026-12-02", in my own time zone.
export function todayKey(now = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

// The first date inside a range, e.g. Last 3 months on 2026-12-02 → "2026-09-02". Null for All.
export function rangeStart(rangeId, today) {
  const range = TIME_RANGES.find((r) => r.id === rangeId)
  if (!range?.months) return null
  const [y, m, d] = today.split('-').map(Number)
  const start = new Date(Date.UTC(y, m - 1 - range.months, 1))
  const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
  start.setUTCDate(Math.min(d, lastDay)) // 31 May − 3 months → 28/29 Feb, not 3 Mar
  return start.toISOString().slice(0, 10)
}

export function filterByTime(matches, rangeId, today) {
  const start = rangeStart(rangeId, today)
  return start ? matches.filter((m) => m.date >= start) : matches
}

// Adds up a group of matches. `changes` is levelChanges() worked out over ALL matches,
// so a match's change doesn't depend on which filter is on.
export function summarize(matches, changes, minMatches = 20) {
  const s = { n: matches.length, wins: 0, losses: 0, ties: 0, gamesMine: 0, gamesTotal: 0, levelTotal: 0, levelN: 0 }
  for (const m of matches) {
    const r = result(m)
    if (r === 'win') s.wins++
    else if (r === 'loss') s.losses++
    else s.ties++
    const g = games(m)
    s.gamesMine += g.mine
    s.gamesTotal += g.total
    const c = changes.get(m.id)
    if (c !== null && c !== undefined) {
      s.levelTotal += c
      s.levelN++
    }
  }
  s.levelTotal = r2(s.levelTotal)
  s.levelAvg = s.levelN ? s.levelTotal / s.levelN : null // not rounded: shown to 3 decimals
  s.winRate = s.n ? s.wins / s.n : null // ties count in the total
  s.gameShare = s.gamesTotal ? s.gamesMine / s.gamesTotal : null // games added up first, then divided
  s.few = s.n < minMatches
  return s
}

const STRENGTHS = ['stronger', 'same', 'weaker', 'unsure']
const cap = (s) => s[0].toUpperCase() + s.slice(1)

// One lens: rows in a fixed order, each summarized, plus how many matches the lens had to leave out.
function lens(matches, changes, settings, keyOf, rowDefs) {
  const kept = matches.filter((m) => keyOf(m) !== null)
  const rows = rowDefs.map(({ key, label }) => ({
    key,
    label,
    ...summarize(kept.filter((m) => keyOf(m) === key), changes, settings.minMatches),
  }))
  return { rows, leftOut: matches.length - kept.length }
}

export function bySide(matches, changes, settings) {
  return lens(matches, changes, settings, (m) => m.side ?? null, [
    { key: 'left', label: 'Left' },
    { key: 'right', label: 'Right' },
  ])
}

export function byOpponent(matches, changes, settings) {
  return lens(matches, changes, settings, (m) => opponentStrength(m, settings),
    STRENGTHS.map((k) => ({ key: k, label: cap(k) })))
}

export function byPartner(matches, changes, settings) {
  return lens(matches, changes, settings, (m) => partnerStrength(m, settings),
    STRENGTHS.map((k) => ({ key: k, label: cap(k) })))
}

// Partner strength split by my partner's side: "weaker-left" = a weaker partner playing on the left.
export function byPartnerSide(matches, changes, settings) {
  const rows = STRENGTHS.flatMap((k) => ['left', 'right'].map((side) => ({
    key: `${k}-${side}`,
    label: `${cap(k)} partner on the ${side}`,
  })))
  return lens(matches, changes, settings, (m) => {
    const side = partnerSide(m)
    return side ? `${partnerStrength(m, settings)}-${side}` : null
  }, rows)
}

// "Weaker partner on the left: −0.21 over 34 matches; −0.006 per match vs +0.002 otherwise."
// "Otherwise" is every other match in the filter, including ones with no side.
export function weakerLeftComparison(matches, changes, settings) {
  const isIt = (m) => partnerSide(m) === 'left' && partnerStrength(m, settings) === 'weaker'
  const it = summarize(matches.filter(isIt), changes, settings.minMatches)
  const others = summarize(matches.filter((m) => !isIt(m)), changes, settings.minMatches)
  return { n: it.n, levelTotal: it.levelTotal, levelAvg: it.levelAvg, othersAvg: others.levelAvg, few: it.few }
}

// Overview tiles: record and the last 5 matches (newest first).
export function overview(matches, changes) {
  const all = summarize(matches, changes)
  const last5 = sortMatches(matches).slice(-5).reverse().map((m) => ({ match: m, result: result(m), change: changes.get(m.id) ?? null }))
  return { ...all, last5 }
}

// Goal 2: how often each shot was ticked, most first. Shots never ticked are left out.
export function shotCounts(matches) {
  const count = (field) => {
    const c = new Map()
    for (const m of matches) for (const s of m[field] || []) c.set(s, (c.get(s) || 0) + 1)
    return [...c].map(([shot, n]) => ({ shot, n })).sort((a, b) => b.n - a.n || SHOTS.indexOf(a.shot) - SHOTS.indexOf(b.shot))
  }
  return { strengths: count('strengths'), toImprove: count('toImprove') }
}

// Goal 2: each focus pick, how many times, and its average 1–5 rating (picks without a rating count in times only).
export function focusSummary(matches) {
  const f = new Map()
  for (const m of matches) {
    if (!m.focus?.shot) continue
    const e = f.get(m.focus.shot) || { shot: m.focus.shot, times: 0, rated: 0, ratingTotal: 0 }
    e.times++
    if (m.focus.rating) {
      e.rated++
      e.ratingTotal += m.focus.rating
    }
    f.set(m.focus.shot, e)
  }
  return [...f.values()]
    .map((e) => ({ shot: e.shot, times: e.times, avgRating: e.rated ? e.ratingTotal / e.rated : null }))
    .sort((a, b) => b.times - a.times || SHOTS.indexOf(a.shot) - SHOTS.indexOf(b.shot))
}

// Matches with any shot ticks or a focus: goal 2 shows "fill these in after each match" until there are 5.
export function goal2Count(matches) {
  return matches.filter((m) => m.strengths?.length || m.toImprove?.length || m.focus?.shot).length
}

// Backup nudge: matches saved since the last backup (all of them if never backed up). Shows at 10.
export const NUDGE_AT = 10
export function matchesSinceBackup(matches, lastBackupAt) {
  return lastBackupAt ? matches.filter((m) => (m.savedAt || '') > lastBackupAt).length : matches.length
}
