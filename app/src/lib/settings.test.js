import { describe, it, expect } from 'vitest'
import { setRule, renameClub, setClubIndoor, deleteClub } from './settings.js'
import { opponentStrength } from './match.js'
import { emptyState } from './storage.js'
import { realMatches } from './test-helpers.js'

const withClubs = () => ({
  ...emptyState(),
  clubs: [{ id: 'c1', name: 'Pluspadel Indoor', indoor: true }, { id: 'c2', name: 'BamVolea', indoor: true }],
  matches: [{ ...realMatches()[0], clubId: 'c1' }],
})

describe('rule numbers', () => {
  it('gap 0.25 → 0.2 moves 15 Nov opponents from same to stronger, with nothing re-saved', () => {
    const state = { ...emptyState(), matches: realMatches() }
    const nov15 = state.matches[0]
    expect(opponentStrength(nov15, state.settings)).toBe('same')
    const { state: next } = setRule(state, 'levelGap', '0,2')
    expect(next.settings.levelGap).toBe(0.2)
    expect(next.matches[0]).toBe(nov15)
    expect(opponentStrength(nov15, next.settings)).toBe('stronger')
  })

  it('refuses numbers out of range, blanks and part-numbers where a whole one is needed', () => {
    const s = emptyState()
    expect(setRule(s, 'levelGap', '').ok).toBe(false)
    expect(setRule(s, 'levelGap', '3').ok).toBe(false)
    expect(setRule(s, 'minReliability', '101').ok).toBe(false)
    expect(setRule(s, 'minMatches', '12.5').error).toBe('Few matches must be a whole number from 1 to 1000.')
    expect(setRule(s, 'minMatches', '12').state.settings.minMatches).toBe(12)
  })
})

describe('clubs', () => {
  it('renames, unless the name is taken', () => {
    expect(renameClub(withClubs(), 'c2', ' BamVolea  Hospitalet ').state.clubs[1].name).toBe('BamVolea Hospitalet')
    expect(renameClub(withClubs(), 'c2', 'pluspadel indoor').ok).toBe(false)
  })
  it('switches indoor or outdoor', () => {
    expect(setClubIndoor(withClubs(), 'c2', false).state.clubs[1].indoor).toBe(false)
  })
  it('removes only a club no match uses', () => {
    expect(deleteClub(withClubs(), 'c1').error).toBe('Used in 1 match, so it stays.')
    expect(deleteClub(withClubs(), 'c2').state.clubs.map((c) => c.id)).toEqual(['c1'])
  })
})
