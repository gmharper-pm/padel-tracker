// The backup file format: the one file format the app reads (Restore) and writes (Save a backup).
// Used by the app (Restore, Save a backup) and by the data-prep scripts in padel-tracker/scripts/.
//
// {
//   version: 1,
//   savedAt: "2026-12-02T18:00:00.000Z",           when this file was made
//   settings: { levelGap: 0.25, minReliability: 70, minMatches: 20, lastBackupAt: null },
//   clubs:   [ { id: "c_1", name: "Pluspadel Indoor", indoor: true } ],
//   players: [ { id: "p_1", name: "Matej" } ],      counts are worked out, not stored
//   matches: [ {
//     id: "m_...", date: "2026-11-15", savedAt: ISO string (orders two matches on one day),
//     clubId, side: "left" | "right" | null,
//     sets: [[3, 6], [2, 6]],                        [my games, their games]
//     me:      { level, reliability },               levels are before the match
//     partner: { playerId, level, reliability },
//     opp1:    { playerId, level, reliability },
//     opp2:    { playerId, level, reliability },
//     levelAfter: number | null,
//     strengths: [shot], toImprove: [shot], focus: { shot, rating } | null,
//     notes: "", source: "manual" | "import" | "practice"
//   } ]
// }
// Not stored, always worked out: result, game share, strengths, level change, current level.

export const VERSION = 1;

export const DEFAULT_SETTINGS = { levelGap: 0.25, minReliability: 70, minMatches: 20, lastBackupAt: null };

import { SHOTS } from '../data/shots.js';
export { SHOTS };

const isLevel = (v) => v === null || (typeof v === 'number' && v >= 0 && v <= 7);
const isRel = (v) => v === null || (typeof v === 'number' && v >= 0 && v <= 100);

// Returns a list of problems; empty means the file is fine to restore.
export function checkBackup(b) {
  const problems = [];
  const bad = (msg) => problems.push(msg);
  if (!b || b.version !== VERSION) return ['not a version 1 padel tracker backup'];
  for (const key of ['clubs', 'players', 'matches']) if (!Array.isArray(b[key])) bad(`${key} missing`);
  if (problems.length) return problems;

  const clubIds = new Set(b.clubs.map((c) => c.id));
  const playerIds = new Set(b.players.map((p) => p.id));
  const names = b.players.map((p) => p.name.toLowerCase());
  if (new Set(names).size !== names.length) bad('two players share a name');
  const matchIds = new Set();

  for (const m of b.matches) {
    const at = `match ${m.id} (${m.date})`;
    if (matchIds.has(m.id)) bad(`${at}: duplicate id`);
    matchIds.add(m.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) bad(`${at}: bad date`);
    if (m.clubId !== null && !clubIds.has(m.clubId)) bad(`${at}: unknown club`);
    if (![null, 'left', 'right'].includes(m.side)) bad(`${at}: bad side`);
    const setsOk = Array.isArray(m.sets) && m.sets.length >= 1 && m.sets.length <= 3 &&
      m.sets.every((s) => s.length === 2 && s.every((g) => Number.isInteger(g) && g >= 0 && g <= 7));
    if (!setsOk) bad(`${at}: sets must be 1–3 pairs of 0–7`);
    if (!isLevel(m.me?.level) || !isRel(m.me?.reliability)) bad(`${at}: bad level for me`);
    if (!isLevel(m.levelAfter ?? null)) bad(`${at}: bad level after`);
    const used = [];
    for (const who of ['partner', 'opp1', 'opp2']) {
      const p = m[who];
      if (!p || !isLevel(p.level) || !isRel(p.reliability)) bad(`${at}: bad level for ${who}`);
      if (p?.playerId != null) {
        if (!playerIds.has(p.playerId)) bad(`${at}: unknown player for ${who}`);
        if (used.includes(p.playerId)) bad(`${at}: same player twice`);
        used.push(p.playerId);
      }
    }
    for (const s of [...(m.strengths || []), ...(m.toImprove || [])]) if (!SHOTS.includes(s)) bad(`${at}: unknown shot "${s}"`);
    if (m.focus) {
      if (!SHOTS.includes(m.focus.shot)) bad(`${at}: unknown focus shot`);
      if (m.focus.rating !== null && ![1, 2, 3, 4, 5].includes(m.focus.rating)) bad(`${at}: focus rating must be 1–5`);
    }
  }
  return problems;
}
