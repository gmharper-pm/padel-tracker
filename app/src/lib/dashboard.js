// Dashboard part 1 (spec, Dashboard): the level chart's points with what hovering shows.
import { chartPoints } from './level.js'
import { result, r2 } from './match.js'
import { scoreText } from './draft.js'

const has = (v) => v !== null && v !== undefined
const pairAvg = (a, b) => (has(a?.level) && has(b?.level) ? r2((a.level + b.level) / 2) : null)

// One point per match at my level before it, then my newest level after (chartPoints).
// Each point carries the hover details: date, result and score, my pair's and the opponents'
// average level, and level change. The "after" point shows only the level.
export function levelChart(matches, changes) {
  const byId = new Map(matches.map((m) => [m.id, m]))
  return chartPoints(matches).map((p, i) => {
    const m = byId.get(p.matchId)
    const before = p.kind === 'before'
    return {
      ...p,
      i,
      result: before ? result(m) : null,
      score: before ? scoreText(m.sets) : null,
      pairAvg: before ? pairAvg(m.me, m.partner) : null,
      oppAvg: before ? pairAvg(m.opp1, m.opp2) : null,
      change: before ? (changes.get(m.id) ?? null) : null,
    }
  })
}

// The y-axis range: lowest to highest, padded and rounded out to 0.05 so the line never touches the edge.
export function levelDomain(points) {
  if (!points.length) return [0, 7]
  const levels = points.map((p) => p.level)
  const lo = Math.min(...levels)
  const hi = Math.max(...levels)
  const pad = Math.max(0.05, (hi - lo) * 0.15)
  return [r2(Math.floor((lo - pad) * 20) / 20), r2(Math.ceil((hi + pad) * 20) / 20)]
}

// Y-axis labels at round steps (0.05, 0.1, 0.25 or 0.5), about 4–7 of them.
export function levelTicks([lo, hi]) {
  const step = [0.05, 0.1, 0.25, 0.5, 1].find((s) => (hi - lo) / s <= 6 + 1e-9) ?? 1
  const first = Math.ceil(lo / step - 1e-9)
  const last = Math.floor(hi / step + 1e-9)
  return Array.from({ length: last - first + 1 }, (_, k) => r2((first + k) * step))
}
