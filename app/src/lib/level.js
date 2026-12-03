// My level over time (spec, Rules): level change, current level and the chart's points.
import { r2 } from './match.js'

// Oldest first. Two matches on one day keep the order they were saved in.
export function sortMatches(matches) {
  return [...matches].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.savedAt || '').localeCompare(b.savedAt || '') || a.id.localeCompare(b.id),
  )
}

const has = (v) => v !== null && v !== undefined

// Level change for every match, as a Map of match id → change (2 decimals) or null.
// My level after minus my level before. If level after is empty: my level before the next match
// minus my level before this one. Null if there's no level to compare.
export function levelChanges(matches) {
  const sorted = sortMatches(matches)
  const changes = new Map()
  sorted.forEach((m, i) => {
    const before = m.me?.level
    let change = null
    if (has(before)) {
      if (has(m.levelAfter)) change = r2(m.levelAfter - before)
      else if (has(sorted[i + 1]?.me?.level)) change = r2(sorted[i + 1].me.level - before)
    }
    changes.set(m.id, change)
  })
  return changes
}

// The newest level after I've entered, or my level before the latest match until then.
// Returns { level, reliability, date, isAfter } or null if no match has a level.
export function currentLevel(matches) {
  const sorted = sortMatches(matches)
  for (let i = sorted.length - 1; i >= 0; i--) {
    const m = sorted[i]
    if (has(m.levelAfter)) return { level: m.levelAfter, reliability: m.me?.reliability ?? null, date: m.date, isAfter: true }
    if (has(m.me?.level)) return { level: m.me.level, reliability: m.me.reliability ?? null, date: m.date, isAfter: false }
  }
  return null
}

// Points for "my level over time": one per match at my level before it, then my newest level after
// as the last point (when the latest match has one). Matches with no level are skipped.
export function chartPoints(matches) {
  const sorted = sortMatches(matches)
  const points = sorted
    .filter((m) => has(m.me?.level))
    .map((m) => ({ date: m.date, level: m.me.level, matchId: m.id, kind: 'before' }))
  const last = sorted.at(-1)
  if (last && has(last.levelAfter)) points.push({ date: last.date, level: last.levelAfter, matchId: last.id, kind: 'after' })
  return points
}

// Start, lowest, highest and current for the chart's markers.
export function chartMarks(points) {
  if (!points.length) return null
  const lowest = points.reduce((a, p) => (p.level < a.level ? p : a))
  const highest = points.reduce((a, p) => (p.level > a.level ? p : a))
  return { start: points[0], lowest, highest, current: points.at(-1) }
}
