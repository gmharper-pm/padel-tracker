import { describe, it, expect } from 'vitest'
import { levelChart, levelDomain, levelTicks } from './dashboard.js'
import { levelChanges } from './level.js'
import { realMatches } from './test-helpers.js'

describe('level chart', () => {
  const real = realMatches()
  const pts = levelChart(real, levelChanges(real))

  it('has a point per match, then 1 Dec’s level after as the last point', () => {
    expect(pts).toHaveLength(11)
    expect(pts.at(-1)).toMatchObject({ kind: 'after', level: 5.22, date: '2026-12-01', result: null })
  })

  it('hovering 15 Nov shows loss 3-6 2-6, pair 5.16 vs opponents 5.40, and level change', () => {
    expect(pts[0]).toMatchObject({ date: '2026-11-15', result: 'loss', score: '3-6 2-6', pairAvg: 5.16, oppAvg: 5.4, change: -0.03 })
  })

  it('a missing level leaves that average blank', () => {
    const m = { ...real[0], opp2: { ...real[0].opp2, level: null } }
    expect(levelChart([m], levelChanges([m]))[0].oppAvg).toBe(null)
  })

  it('pads the y-axis and rounds it out to 0.05', () => {
    expect(levelDomain(pts)).toEqual([5.1, 5.4])
    expect(levelDomain([])).toEqual([0, 7])
  })
})

describe('level axis', () => {
  it('labels round steps: 0.05 for a narrow range, 0.1 for a wider one', () => {
    expect(levelTicks([5.1, 5.4])).toEqual([5.1, 5.15, 5.2, 5.25, 5.3, 5.35, 5.4])
    expect(levelTicks([4.7, 5.25])).toEqual([4.7, 4.8, 4.9, 5, 5.1, 5.2])
  })
})
