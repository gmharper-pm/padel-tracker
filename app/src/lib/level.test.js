import { describe, it, expect } from 'vitest'
import { levelChanges, currentLevel, chartPoints, chartMarks, sortMatches } from './level.js'
import { match, realMatches } from './test-helpers.js'

describe('level change', () => {
  const real = realMatches()
  const changes = levelChanges(real)
  const on = (date) => changes.get(real.find((m) => m.date === date).id)

  it('1 Dec: before 5.26, after 5.22 → −0.04', () => expect(on('2026-12-01')).toBe(-0.04))
  it('26 Nov: no after, next before 5.26, this 5.29 → −0.03', () => expect(on('2026-11-26')).toBe(-0.03))
  it('17 Nov: level after 5.23 wins over the next match', () => expect(on('2026-11-17')).toBe(0.04))
  it('5.22 then 5.19: the first −0.03, the latest (no after) none', () => {
    const a = match({ date: '2026-01-01', me: 5.22 })
    const b = match({ date: '2026-01-02', me: 5.19 })
    const c = levelChanges([b, a])
    expect(c.get(a.id)).toBe(-0.03)
    expect(c.get(b.id)).toBe(null)
  })
  it('a match with no level of mine is left out, and so is the one before it', () => {
    const a = match({ date: '2026-01-01', me: 5.2 })
    const b = match({ date: '2026-01-02', me: null })
    const c = levelChanges([a, b])
    expect(c.get(a.id)).toBe(null)
    expect(c.get(b.id)).toBe(null)
  })
  it('two matches on one day stay in the order they were saved', () => {
    const late = match({ date: '2026-01-01', me: 5.3, savedAt: '2026-01-01T22:00:00.000Z' })
    const early = match({ date: '2026-01-01', me: 5.2, savedAt: '2026-01-01T18:00:00.000Z' })
    expect(sortMatches([late, early]).map((m) => m.me.level)).toEqual([5.2, 5.3])
    expect(levelChanges([late, early]).get(early.id)).toBe(0.1)
  })
})

describe('current level', () => {
  it('after filling in 5.22 for 1 Dec, current level is 5.22', () => expect(currentLevel(realMatches()).level).toBe(5.22))
  it('until then, my level before the latest match', () => {
    const real = realMatches()
    real.at(-1).levelAfter = null
    expect(currentLevel(real)).toMatchObject({ level: 5.26, isAfter: false })
  })
  it('no matches → none', () => expect(currentLevel([])).toBe(null))
})

describe('chart points', () => {
  it('one point per match at level before, then the newest level after', () => {
    const pts = chartPoints(realMatches())
    expect(pts).toHaveLength(11)
    expect(pts[0]).toMatchObject({ date: '2026-11-15', level: 5.22, kind: 'before' })
    expect(pts.at(-1)).toMatchObject({ date: '2026-12-01', level: 5.22, kind: 'after' })
  })
  it('marks start, lowest, highest and current', () => {
    const marks = chartMarks(chartPoints(realMatches()))
    expect(marks.start.level).toBe(5.22)
    expect(marks.lowest.level).toBe(5.19)
    expect(marks.highest.level).toBe(5.34)
    expect(marks.current.level).toBe(5.22)
  })
})
