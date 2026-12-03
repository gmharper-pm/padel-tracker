import { describe, it, expect } from 'vitest'
import { result, gameShare, opponentStrength, partnerStrength, partnerSide, checkMatch } from './match.js'
import { match, settings, realMatches } from './test-helpers.js'

describe('result', () => {
  it('3-6 2-6 is a loss', () => expect(result(match({ sets: [[3, 6], [2, 6]] }))).toBe('loss'))
  it('6-4 3-6 7-5 is a win', () => expect(result(match({ sets: [[6, 4], [3, 6], [7, 5]] }))).toBe('win'))
  it('6-4 4-6 with no third set is a tie', () => expect(result(match({ sets: [[6, 4], [4, 6]] }))).toBe('tie'))
  it('an equal set counts for neither: 6-4 6-6 is a win', () => expect(result(match({ sets: [[6, 4], [6, 6]] }))).toBe('win'))
})

describe('game share', () => {
  it('3-6 2-6 = 5 ÷ 17 = 29%', () => expect(Math.round(gameShare(match({ sets: [[3, 6], [2, 6]] })) * 100)).toBe(29))
  it('6-3 6-4 = 63%', () => expect(Math.round(gameShare(match({ sets: [[6, 3], [6, 4]] })) * 100)).toBe(63))
})

describe('opponent strength', () => {
  const nov15 = realMatches()[0]
  it('15 Nov: gap 0.24, partner at exactly 70% → same', () => expect(opponentStrength(nov15, settings)).toBe('same'))
  it('17 Nov: an opponent at 54% → unsure', () => expect(opponentStrength(realMatches()[1], settings)).toBe('unsure'))
  it('changing the gap to 0.2 makes 15 Nov stronger, without re-saving', () =>
    expect(opponentStrength(nov15, { ...settings, levelGap: 0.2 })).toBe('stronger'))
  it('a gap of exactly 0.25 is same, even when the computer gets 0.2500000000000009', () =>
    expect(opponentStrength(match({ me: 4.8, partner: 5.08, opp1: 5.19, opp2: 5.19 }), settings)).toBe('same'))
  it('a gap of 0.255 rounds to 0.26: stronger (the computer gets 0.25499…)', () =>
    expect(opponentStrength(match({ me: 4.8, partner: 4.87, opp1: 5.09, opp2: 5.09 }), settings)).toBe('stronger'))
  it('a gap of −0.255 rounds to −0.26: weaker', () =>
    expect(opponentStrength(match({ me: 5.09, partner: 5.09, opp1: 4.8, opp2: 4.87 }), settings)).toBe('weaker'))
  it('0.26 is stronger, −0.26 weaker', () => {
    expect(opponentStrength(match({ me: 5, partner: 5, opp1: 5.26, opp2: 5.26 }), settings)).toBe('stronger')
    expect(opponentStrength(match({ me: 5, partner: 5, opp1: 4.74, opp2: 4.74 }), settings)).toBe('weaker')
  })
  it('an opponent at 69% → unsure; at 70% passes', () => {
    expect(opponentStrength(match({ opp2Rel: 69 }), settings)).toBe('unsure')
    expect(opponentStrength(match({ opp2Rel: 70 }), settings)).toBe('same')
  })
  it('a partner at 69% → unsure for both strengths', () => {
    const m = match({ partnerRel: 69 })
    expect(opponentStrength(m, settings)).toBe('unsure')
    expect(partnerStrength(m, settings)).toBe('unsure')
  })
  it('my own reliability is not checked', () => expect(opponentStrength(match({ meRel: 10 }), settings)).toBe('same'))
  it('a missing level → unsure', () => {
    expect(opponentStrength(match({ opp1: null }), settings)).toBe('unsure')
    expect(opponentStrength(match({ me: null }), settings)).toBe('unsure')
  })
})

describe('partner strength', () => {
  it('15 Nov: 5.1 − 5.22 = −0.12, partner at exactly 70% → same', () =>
    expect(partnerStrength(realMatches()[0], settings)).toBe('same'))
  it('stronger and weaker past 0.25', () => {
    expect(partnerStrength(match({ me: 5.2, partner: 5.5 }), settings)).toBe('stronger')
    expect(partnerStrength(match({ me: 5.2, partner: 4.9 }), settings)).toBe('weaker')
  })
  it('opponents’ reliability doesn’t matter', () => expect(partnerStrength(match({ opp1Rel: 20 }), settings)).toBe('same'))
  it('partner plays the other side; unknown when my side is', () => {
    expect(partnerSide(match({ side: 'right' }))).toBe('left')
    expect(partnerSide(match({ side: 'left' }))).toBe('right')
    expect(partnerSide(match({ side: null }))).toBe(null)
  })
})

describe('saving a match', () => {
  it('only date, side and 6-3 6-4 is enough: a win, 63%, opponents unsure', () => {
    const m = match({ me: null, partner: null, opp1: null, opp2: null, sets: [[6, 3], [6, 4]] })
    expect(checkMatch(m)).toEqual([])
    expect(result(m)).toBe('win')
    expect(opponentStrength(m, settings)).toBe('unsure')
  })
  it('needs a date, a side and a complete set', () => {
    expect(checkMatch(match({ date: '' }))).toHaveLength(1)
    expect(checkMatch(match({ side: null }))).toHaveLength(1)
    expect(checkMatch(match({ sets: [] }))).toHaveLength(1)
    expect(checkMatch(match({ sets: [[6, null]] }))).toHaveLength(1)
    expect(checkMatch(match({ sets: [[8, 6]] }))).toHaveLength(1)
  })
})
