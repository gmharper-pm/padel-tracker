// Builds matches for tests. Only what a test cares about needs giving.
import { DEFAULT_SETTINGS } from './format.js'

export const settings = { ...DEFAULT_SETTINGS }

let n = 0
export function match({ date = '2026-11-15', side = 'right', sets = [[6, 3], [6, 4]], me = 5.2, meRel = 94,
  partner = 5.2, partnerRel = 90, opp1 = 5.2, opp1Rel = 90, opp2 = 5.2, opp2Rel = 90, levelAfter = null, ...rest } = {}) {
  n++
  return {
    id: `m_t${String(n).padStart(4, '0')}`,
    date,
    savedAt: `${date}T20:00:${String(n % 60).padStart(2, '0')}.000Z`,
    clubId: null,
    side,
    sets,
    me: { level: me, reliability: meRel },
    partner: { playerId: null, level: partner, reliability: partnerRel },
    opp1: { playerId: null, level: opp1, reliability: opp1Rel },
    opp2: { playerId: null, level: opp2, reliability: opp2Rel },
    levelAfter,
    strengths: [],
    toImprove: [],
    focus: null,
    notes: '',
    source: 'manual',
    ...rest,
  }
}

// The 10 real matches from matches.csv (levels only), with 1 Dec's level after 5.22.
export const realMatches = () => [
  match({ date: '2026-11-15', sets: [[3, 6], [2, 6]], me: 5.22, partner: 5.1, partnerRel: 70, opp1: 5.1, opp1Rel: 92, opp2: 5.7, opp2Rel: 95 }),
  match({ date: '2026-11-17', sets: [[6, 3], [6, 4]], me: 5.19, partner: 5.7, partnerRel: 93, opp1: 5.6, opp1Rel: 54, opp2: 5.6, opp2Rel: 92, levelAfter: 5.23 }),
  match({ date: '2026-11-18', sets: [[7, 6], [6, 4]], me: 5.23, partner: 5.55, partnerRel: 86, opp1: 4.62, opp1Rel: 88, opp2: 5.17, opp2Rel: 90 }),
  match({ date: '2026-11-19', sets: [[7, 6], [6, 1]], me: 5.26, partner: 5.43, partnerRel: 95, opp1: 5.28, opp1Rel: 95, opp2: 5.11, opp2Rel: 90 }),
  match({ date: '2026-11-20', sets: [[6, 4], [6, 1]], me: 5.29, partner: 5.42, partnerRel: 55, opp1: 5.23, opp1Rel: 70, opp2: 5.9, opp2Rel: 60 }),
  match({ date: '2026-11-21', sets: [[3, 6], [6, 7]], me: 5.34, partner: 5.48, partnerRel: 92, opp1: 5.32, opp1Rel: 80, opp2: 5.1, opp2Rel: 60 }),
  match({ date: '2026-11-24', sets: [[6, 4], [4, 6], [6, 2]], me: 5.29, partner: 5.83, partnerRel: 95, opp1: 6.0, opp1Rel: 80, opp2: 5.39, opp2Rel: 90 }),
  match({ date: '2026-11-25', side: 'left', sets: [[2, 6], [2, 6]], me: 5.33, partner: 5.69, partnerRel: 76, opp1: 5.52, opp1Rel: 95, opp2: 5.45, opp2Rel: 95 }),
  match({ date: '2026-11-26', sets: [[7, 6], [4, 6], [0, 6]], me: 5.29, partner: 5.2, partnerRel: 95, opp1: 5.72, opp1Rel: 95, opp2: 5.21, opp2Rel: 20 }),
  match({ date: '2026-12-01', sets: [[6, 7], [6, 7]], me: 5.26, partner: 5.59, partnerRel: 59, opp1: 5.3, opp1Rel: 54, opp2: 5.17, opp2Rel: 89, levelAfter: 5.22 }),
]
