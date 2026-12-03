import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  rangeStart, filterByTime, summarize, bySide, byOpponent, byPartnerSide, weakerLeftComparison,
  overview, shotCounts, focusSummary, goal2Count, matchesSinceBackup,
} from './lenses.js'
import { levelChanges } from './level.js'
import { match, settings, realMatches } from './test-helpers.js'

const practice = JSON.parse(readFileSync(new URL('../../../test-data/practice-backup.json', import.meta.url), 'utf8'))

describe('time filter', () => {
  it('Last 3 months on 2 Dec starts 2 Sep', () => expect(rangeStart('3m', '2026-12-02')).toBe('2026-09-02'))
  it('Last 12 months on 2 Dec starts 2 Dec last year', () => expect(rangeStart('12m', '2026-12-02')).toBe('2025-12-02'))
  it('31 May minus 3 months is 28 Feb, not March', () => expect(rangeStart('3m', '2026-05-31')).toBe('2026-02-28'))
  it('All keeps everything', () => {
    const ms = [match({ date: '2020-01-01' }), match({ date: '2026-12-01' })]
    expect(filterByTime(ms, 'all', '2026-12-02')).toHaveLength(2)
    expect(filterByTime(ms, '3m', '2026-12-02')).toHaveLength(1)
  })
})

describe('adding up a group', () => {
  it('10 wins, 8 losses, 2 ties = 50% win rate, ties in the total', () => {
    const ms = [
      ...Array.from({ length: 10 }, () => match({ sets: [[6, 0], [6, 0]] })),
      ...Array.from({ length: 8 }, () => match({ sets: [[0, 6], [0, 6]] })),
      ...Array.from({ length: 2 }, () => match({ sets: [[6, 4], [4, 6]] })),
    ]
    const s = summarize(ms, levelChanges(ms))
    expect(s).toMatchObject({ n: 20, wins: 10, losses: 8, ties: 2, winRate: 0.5, few: false })
  })
  it('game share adds up games first, then divides', () => {
    const ms = [match({ sets: [[6, 0]] }), match({ sets: [[1, 6], [1, 6]] })] // 8 ÷ 20, not avg(100%, 14%)
    expect(summarize(ms, levelChanges(ms)).gameShare).toBe(0.4)
  })
  it('fewer than 20 matches is "few"; the cut-off can change', () => {
    const ms = Array.from({ length: 12 }, () => match())
    expect(summarize(ms, levelChanges(ms)).few).toBe(true)
    expect(summarize(ms, levelChanges(ms), 10).few).toBe(false)
  })
  it('a match with no level change still counts for win rate and game share', () => {
    const real = realMatches()
    const s = summarize(real, levelChanges(real))
    expect(s.n).toBe(10)
    expect(s.levelN).toBe(10) // 1 Dec now has a level after
    real.at(-1).levelAfter = null
    expect(summarize(real, levelChanges(real))).toMatchObject({ n: 10, levelN: 9 })
  })
})

describe('lenses', () => {
  it('matches with no side are left out of the side lens and partner × side, but not opponent strength', () => {
    const ms = [match({ side: null }), match({ side: 'left' }), match({ side: 'right' })]
    const ch = levelChanges(ms)
    expect(bySide(ms, ch, settings).leftOut).toBe(1)
    expect(byPartnerSide(ms, ch, settings).leftOut).toBe(1)
    expect(byOpponent(ms, ch, settings).leftOut).toBe(0)
  })
  it('400 past matches + 30 new → side lens from the 30, "400 matches left out"', () => {
    const ms = [...Array.from({ length: 400 }, () => match({ side: null })), ...Array.from({ length: 30 }, () => match())]
    const lens = bySide(ms, levelChanges(ms), settings)
    expect(lens.leftOut).toBe(400)
    expect(lens.rows.find((r) => r.key === 'right').n).toBe(30)
  })
  it('real data: 4 same, 5 unsure, 1 weaker opponents', () => {
    const real = realMatches()
    const rows = Object.fromEntries(byOpponent(real, levelChanges(real), settings).rows.map((r) => [r.key, r.n]))
    expect(rows).toEqual({ stronger: 0, same: 4, weaker: 1, unsure: 5 })
  })
  it('a weaker partner when I play right is "weaker partner on the left"', () => {
    const ms = [match({ side: 'right', me: 5.2, partner: 4.8 })]
    const row = byPartnerSide(ms, levelChanges(ms), settings).rows.find((r) => r.key === 'weaker-left')
    expect(row.label).toBe('Weaker partner on the left')
    expect(row.n).toBe(1)
  })
  it('weaker partner on the left, on the practice data, matches a separate hand count', () => {
    // Hand count from a separate script during step 1: 29 matches; −0.14 over 28; −0.005 vs +0.005 per match.
    const c = weakerLeftComparison(practice.matches, levelChanges(practice.matches), practice.settings)
    expect(c.n).toBe(29)
    expect(c.levelTotal).toBe(-0.14)
    expect(c.levelAvg.toFixed(3)).toBe('-0.005')
    expect(c.othersAvg.toFixed(3)).toBe('0.005')
  })
})

describe('overview and goal 2', () => {
  it('last 5 matches are the newest first', () => {
    const real = realMatches()
    const o = overview(real, levelChanges(real))
    expect(o.last5.map((x) => x.match.date)).toEqual(['2026-12-01', '2026-11-26', '2026-11-25', '2026-11-24', '2026-11-21'])
    expect(o.last5[0]).toMatchObject({ result: 'loss', change: -0.04 })
  })
  it('counts shots, most ticked first', () => {
    const ms = [match({ strengths: ['bandeja', 'lob'] }), match({ strengths: ['bandeja'], toImprove: ['serve'] })]
    expect(shotCounts(ms).strengths).toEqual([{ shot: 'bandeja', n: 2 }, { shot: 'lob', n: 1 }])
    expect(shotCounts(ms).toImprove).toEqual([{ shot: 'serve', n: 1 }])
  })
  it('focus: times picked and average rating; a pick without a rating counts in times only', () => {
    const ms = [
      match({ focus: { shot: 'lob', rating: 2 } }),
      match({ focus: { shot: 'lob', rating: 4 } }),
      match({ focus: { shot: 'lob', rating: null } }),
    ]
    expect(focusSummary(ms)).toEqual([{ shot: 'lob', times: 3, avgRating: 3 }])
  })
  it('goal 2 counts matches with any ticks or a focus', () => {
    expect(goal2Count([match(), match({ strengths: ['lob'] }), match({ focus: { shot: 'lob', rating: null } })])).toBe(2)
  })
})

describe('backup nudge', () => {
  it('counts matches saved since the last backup', () => {
    const ms = [match({ savedAt: '2026-11-01T10:00:00.000Z' }), match({ savedAt: '2026-11-03T10:00:00.000Z' })]
    expect(matchesSinceBackup(ms, '2026-11-02T00:00:00.000Z')).toBe(1)
    expect(matchesSinceBackup(ms, null)).toBe(2)
  })
  it('practice data: 12 since its last backup, so the nudge shows', () =>
    expect(matchesSinceBackup(practice.matches, practice.settings.lastBackupAt)).toBe(12))
})
