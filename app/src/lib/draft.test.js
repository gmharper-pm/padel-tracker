import { describe, it, expect } from 'vitest'
import { emptyDraft, draftFromMatch, draftToMatch, saveMatch, deleteMatch, setLevelAfter, addClub } from './draft.js'
import { result, gameShare, opponentStrength, partnerStrength } from './match.js'
import { emptyState } from './storage.js'
import { checkBackup } from './format.js'
import { settings } from './test-helpers.js'

const fill = (draft, patch) => ({ ...draft, ...patch })
const person = (name, level, reliability) => ({ name, level, reliability })
const state0 = () => emptyState()

// 15 Nov: 3-6 2-6, me 5.22, partner 5.1 at 70%, opponents 5.1 (92%) and 5.7 (95%).
const nov15 = (state) => fill(emptyDraft(state, '2026-11-15'), {
  side: 'right',
  sets: [[3, 6], [2, 6], [null, null]],
  me: { level: '5.22', reliability: '94' },
  partner: person('Matej', '5.1', '70'),
  opp1: person('Ana', '5,1', '92'), // comma decimals work too
  opp2: person('Luis', '5.7', '95'),
})

describe('draftToMatch', () => {
  it('works out the 15 Nov match live: loss, 29%, opponents same, partner same', () => {
    const { match, problems } = draftToMatch(nov15(state0()))
    expect(problems).toEqual([])
    expect(result(match)).toBe('loss')
    expect(Math.round(gameShare(match) * 100)).toBe(29)
    expect(opponentStrength(match, settings)).toBe('same')
    expect(partnerStrength(match, settings)).toBe('same')
  })

  it('saves with only date, side and 6-3 6-4: win, 63%, opponents unsure', () => {
    const d = fill(emptyDraft(state0(), '2026-12-02'), { side: 'left', sets: [[6, 3], [6, 4], [null, null]] })
    const { match, problems } = draftToMatch(d)
    expect(problems).toEqual([])
    expect(result(match)).toBe('win')
    expect(Math.round(gameShare(match) * 100)).toBe(63)
    expect(opponentStrength(match, settings)).toBe('unsure')
    expect(match.me).toEqual({ level: null, reliability: null })
  })

  it('needs a side and at least one whole set', () => {
    const d = emptyDraft(state0(), '2026-12-02')
    expect(draftToMatch(d).problems).toEqual(['Pick your side.', 'Enter at least one set, each score 0–7.'])
    const half = fill(d, { side: 'left', sets: [[6, 3], [4, null], [null, null]] })
    expect(draftToMatch(half).problems).toEqual(['Set 2 needs both scores.'])
  })

  it('refuses levels outside 0–7, reliability outside 0–100 and one name twice', () => {
    const d = fill(nov15(state0()), { me: { level: '52', reliability: '940' }, opp2: person('matej ', '5.7', '95') })
    expect(draftToMatch(d).problems).toEqual([
      'The same name is in the match twice.', 'Your level must be 0–7.', 'Your reliability must be 0–100%.',
    ])
  })
})

describe('saveMatch', () => {
  it('adds players by name, reuses them whatever the capitals, and the file stays valid', () => {
    const a = draftToMatch(nov15(state0()))
    let { state } = saveMatch(state0(), a.match, a.names, new Date('2026-11-15T20:00:00Z'))
    expect(state.players.map((p) => p.name)).toEqual(['Matej', 'Ana', 'Luis'])

    const b = draftToMatch(fill(nov15(state), { date: '2026-11-17', opp1: person('matej', '', ''), partner: person('Ana', '', '') }))
    state = saveMatch(state, b.match, b.names).state
    expect(state.players.map((p) => p.name)).toEqual(['Matej', 'Ana', 'Luis'])
    expect(state.matches[1].opp1.playerId).toBe(state.matches[0].partner.playerId)
    expect(checkBackup({ ...state, version: 1 })).toEqual([])
  })

  it('a new match gets my current level; other players’ old levels are not filled in', () => {
    const a = draftToMatch(fill(nov15(state0()), { levelAfter: '5.19' }))
    const { state } = saveMatch(state0(), a.match, a.names)
    const next = emptyDraft(state, '2026-11-17')
    expect(next.me).toEqual({ level: '5.19', reliability: '94' })
    expect(next.partner).toEqual({ name: '', level: '', reliability: '' })
  })

  it('editing keeps the id and saved time; a player no longer in any match is dropped', () => {
    const a = draftToMatch(nov15(state0()))
    const first = saveMatch(state0(), a.match, a.names)
    const draft = draftFromMatch(first.match, first.state.players)
    expect(draft.partner.name).toBe('Matej')
    const edited = draftToMatch(fill(draft, { sets: [[6, 3], [6, 4], [null, null]], partner: person('Matej 2', '5.1', '70') }))
    const { state, match } = saveMatch(first.state, edited.match, edited.names)
    expect(state.matches).toHaveLength(1)
    expect(match.id).toBe(first.match.id)
    expect(match.savedAt).toBe(first.match.savedAt)
    expect(result(match)).toBe('win')
    expect(state.players.map((p) => p.name).sort()).toEqual(['Ana', 'Luis', 'Matej 2'])
  })
})

describe('Matches list changes', () => {
  const saved = () => {
    const a = draftToMatch(nov15(state0()))
    return saveMatch(state0(), a.match, a.names)
  }

  it('fills in level after a day later', () => {
    const { state, match } = saved()
    const res = setLevelAfter(state, match.id, '5.19')
    expect(res.state.matches[0].levelAfter).toBe(5.19)
    expect(setLevelAfter(state, match.id, '51.9').ok).toBe(false)
  })

  it('deletes a match and its now-unused players', () => {
    const { state, match } = saved()
    const after = deleteMatch(state, match.id)
    expect(after.matches).toEqual([])
    expect(after.players).toEqual([])
  })
})

describe('addClub', () => {
  it('adds a club once, with indoor or outdoor', () => {
    const res = addClub(state0(), ' Pluspadel  Indoor ', true)
    expect(res.club).toMatchObject({ name: 'Pluspadel Indoor', indoor: true })
    expect(addClub(res.state, 'pluspadel indoor', false).ok).toBe(false)
    expect(addClub(state0(), 'Club', null).error).toBe('Pick indoor or outdoor.')
  })
})
