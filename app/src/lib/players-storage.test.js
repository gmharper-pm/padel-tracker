import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { searchPlayers, ensurePlayer, renamePlayer, mergePlayers, playerCounts } from './players.js'
import { load, save, parse, makeBackup, emptyState, STORAGE_KEY } from './storage.js'
import { match } from './test-helpers.js'

const practiceText = readFileSync(new URL('../../../test-data/practice-backup.json', import.meta.url), 'utf8')

const players = [{ id: 'p1', name: 'Matej' }, { id: 'p2', name: 'Matej 2' }, { id: 'p3', name: 'Jordi' }]
const withPeople = (partner, opp1, opp2) => {
  const m = match()
  m.partner.playerId = partner
  m.opp1.playerId = opp1
  m.opp2.playerId = opp2
  return m
}
const matches = [withPeople('p1', 'p3', null), withPeople('p1', null, null), withPeople('p1', null, null), withPeople('p3', 'p1', null)]

describe('players', () => {
  it('counts partner and opponent separately', () => {
    expect(playerCounts(matches).get('p1')).toEqual({ partner: 3, opponent: 1 })
  })
  it('typing "matej" offers Matej (partner 3×, opponent 1×) and Matej 2, capitals ignored', () => {
    const found = searchPlayers(players, matches, 'matej')
    expect(found.map((p) => p.name)).toEqual(['Matej', 'Matej 2'])
    expect(found[0]).toMatchObject({ partner: 3, opponent: 1 })
  })
  it('blank text offers nobody', () => expect(searchPlayers(players, matches, '  ')).toEqual([]))
  it('typing an existing name in other capitals reuses that player', () => {
    const r = ensurePlayer(players, '  matej ')
    expect(r.id).toBe('p1')
    expect(r.players).toBe(players)
  })
  it('a new name adds a new player; "Matej 3" is a new person', () => {
    const r = ensurePlayer(players, 'Matej 3')
    expect(r.players).toHaveLength(4)
    expect(r.players.at(-1).name).toBe('Matej 3')
  })
  it('a blank name means no player', () => expect(ensurePlayer(players, '').id).toBe(null))
  it('rename: blocked if the name is taken (any capitals)', () => {
    expect(renamePlayer(players, 'p3', 'MATEJ').ok).toBe(false)
    expect(renamePlayer(players, 'p3', 'Jordi R').players[2].name).toBe('Jordi R')
  })
  it('merge repoints every match and removes the old player', () => {
    const state = { players, matches: [withPeople('p2', null, null), withPeople(null, 'p2', 'p3')] }
    const r = mergePlayers(state, 'p2', 'p1')
    expect(r.ok).toBe(true)
    expect(r.state.players.map((p) => p.id)).toEqual(['p1', 'p3'])
    expect(r.state.matches[0].partner.playerId).toBe('p1')
    expect(r.state.matches[1].opp1.playerId).toBe('p1')
  })
  it('merge is blocked if they played in the same match, and lists those matches', () => {
    const clash = withPeople('p1', 'p2', null)
    const r = mergePlayers({ players, matches: [clash, withPeople('p2', null, null)] }, 'p2', 'p1')
    expect(r.ok).toBe(false)
    expect(r.clashes).toEqual([clash])
  })
})

describe('storage', () => {
  const memory = () => {
    const data = new Map()
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), data }
  }

  it('first visit: empty, no error', () => {
    expect(load(memory())).toEqual({ state: emptyState(), error: null })
  })
  it('what is saved comes back', () => {
    const store = memory()
    const state = { ...emptyState(), matches: [match()] }
    save(state, store)
    expect(load(store).state.matches).toEqual(state.matches)
  })
  it('damaged saved data: empty state plus an error, and the damaged text is left alone', () => {
    const store = memory()
    store.setItem(STORAGE_KEY, '{oops')
    const r = load(store)
    expect(r.error).toMatch(/couldn’t be read/)
    expect(store.getItem(STORAGE_KEY)).toBe('{oops')
  })
  it('the practice file restores: 118 matches, Dec 2025 to Nov 2026', () => {
    const r = parse(practiceText)
    expect(r.ok).toBe(true)
    expect(r.summary).toMatchObject({ matches: 118, from: '2025-12-03', to: '2026-11-27', players: 20, clubs: 5 })
  })
  it('rejects a file that isn’t a backup, a damaged one, and one from a newer version', () => {
    expect(parse('hello').ok).toBe(false)
    expect(parse(JSON.stringify({ version: 1, clubs: [], players: [], matches: [{ id: 'x', date: 'nope', sets: [] }] }))).toMatchObject({ ok: false, error: 'This backup file is damaged.' })
    expect(parse(JSON.stringify({ version: 2 })).error).toMatch(/newer version/)
  })
  it('backup → delete all → restore brings everything back', () => {
    const state = parse(practiceText).state
    const { text, fileName, state: after } = makeBackup(state, new Date(2026, 11, 2, 18, 0))
    expect(fileName).toBe('padel-tracker-backup-2026-12-02.json')
    expect(after.settings.lastBackupAt).toBeTruthy()
    const back = parse(text)
    expect(back.ok).toBe(true)
    expect(back.state.matches).toEqual(state.matches)
    expect(back.state.players).toEqual(state.players)
    expect(back.state.settings).toEqual(after.settings)
  })
  it('restoring a file with no "last backup" treats the file itself as the backup', () => {
    const r = parse(JSON.stringify({ version: 1, savedAt: '2026-12-02T10:00:00.000Z', clubs: [], players: [], matches: [] }))
    expect(r.state.settings.lastBackupAt).toBe('2026-12-02T10:00:00.000Z')
    expect(r.state.settings.levelGap).toBe(0.25)
  })
})
