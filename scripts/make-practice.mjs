// Makes the practice matches: made-up data for testing while building. Never mix with real matches.
// Fixed seed, so it makes the same file every time.
// Usage: node scripts/make-practice.mjs [test-data/practice-backup.json]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION, DEFAULT_SETTINGS, SHOTS, checkBackup } from '../app/src/lib/format.js';

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(process.argv[2] || `${here}/../test-data/practice-backup.json`);

// Small seeded random number generator (mulberry32).
let seed = 20261202;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a, b) => a + rand() * (b - a);
const chance = (p) => rand() < p;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const clubs = [
  { id: 'c_1', name: 'Practice Indoor Gavà', indoor: true },
  { id: 'c_2', name: 'Practice Indoor Sants', indoor: true },
  { id: 'c_3', name: 'Practice Indoor Hospitalet', indoor: true },
  { id: 'c_4', name: 'Practice Outdoor Beach', indoor: false },
  { id: 'c_5', name: 'Practice Outdoor Park', indoor: false },
];

// 20 made-up players, including "Matej" and "Matej 2" to test the unique-name rule.
const names = ['Matej', 'Matej 2', 'Jordi', 'Marc', 'Pau', 'Albert', 'Sergi', 'Oriol', 'Javi', 'David',
  'Alex', 'Nacho', 'Toni', 'Dani', 'Edu', 'Lucas', 'Hugo', 'Iker', 'Raul', 'Biel'];
const players = names.map((name, i) => ({ id: `p_${i + 1}`, name }));

// Dates: about 2–3 matches a week, 1 Dec 2025 to 30 Nov 2026, with a few double-match days.
const dates = [];
for (let d = new Date('2025-12-01T12:00:00Z'); d <= new Date('2026-11-30T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) {
  if (chance(0.33)) dates.push(d.toISOString().slice(0, 10));
}
for (const extra of ['2026-03-14', '2026-07-04', '2026-10-17']) dates.push(extra); // same-day pairs
dates.sort();

// A set won by the winner: 6-0..6-4, 7-5 or 7-6.
const setScore = (iWin) => {
  const loser = pick([0, 1, 2, 3, 4, 4, 5, 6]);
  const s = loser <= 4 ? [6, loser] : [7, loser];
  return iWin ? s : [s[1], s[0]];
};

let level = 4.88;
let tiesLeft = 4;
const matches = dates.map((date, i) => {
  const me = level;
  const side = chance(0.7) ? 'right' : 'left';

  // Partner: weaker, same or stronger than me. Opponents: around my pair's average.
  const partnerKind = pick(['weaker', 'weaker', 'same', 'same', 'stronger']);
  const partnerLevel = r2(clamp(me + { weaker: between(-0.75, -0.3), same: between(-0.22, 0.22), stronger: between(0.3, 0.8) }[partnerKind], 2, 7));
  const pair = (me + partnerLevel) / 2;
  const oppKind = pick(['weaker', 'same', 'same', 'stronger']);
  const oppAvg = pair + { weaker: between(-0.6, -0.3), same: between(-0.2, 0.2), stronger: between(0.3, 0.6) }[oppKind];
  const spread = between(0, 0.5);
  const o1 = r2(clamp(oppAvg + spread / 2, 2, 7));
  const o2 = r2(clamp(oppAvg - spread / 2, 2, 7));

  const rel = () => (chance(0.09) ? Math.round(between(30, 69)) : Math.round(between(70, 98)));
  const [pId, o1Id, o2Id] = [...players].sort(() => rand() - 0.5).slice(0, 3).map((p) => (chance(0.15) ? null : p.id));

  // Win chance: better when opponents are weaker; a weaker partner on the left costs a bit more.
  let pWin = 0.5 + (pair - oppAvg) * 0.9;
  if (partnerKind === 'weaker' && side === 'right') pWin -= 0.12;
  const iWin = chance(clamp(pWin, 0.08, 0.92));

  let sets;
  if (tiesLeft > 0 && i % 29 === 7) {
    tiesLeft--;
    sets = [setScore(true), setScore(false)]; // one set each, no third: a tie
  } else if (chance(0.3)) {
    sets = [setScore(iWin), setScore(!iWin), setScore(iWin)];
  } else {
    sets = [setScore(iWin), setScore(iWin)];
  }

  // Move my level for the next match.
  const mine = sets.reduce((a, s) => a + s[0], 0);
  const theirs = sets.reduce((a, s) => a + s[1], 0);
  const surprise = iWin ? clamp(oppAvg - pair, -0.3, 0.5) : clamp(oppAvg - pair, -0.5, 0.3);
  const weakerLeft = partnerKind === 'weaker' && side === 'right' ? -0.012 : 0; // so the comparison line has a story
  level = r2(clamp(level + (mine > theirs ? 0.037 : -0.02) + surprise * 0.03 + weakerLeft + between(-0.01, 0.01), 3.5, 6.5));

  // Shot ticks and focus only in the last ~2 months (real tick data starts 17 Nov).
  const ticked = date >= '2026-10-01';
  const someShots = (n) => [...SHOTS].sort(() => rand() - 0.5).slice(0, n);

  return {
    id: `m_prac_${String(i + 1).padStart(3, '0')}`,
    date,
    savedAt: `${date}T${String(19 + (dates[i - 1] === date ? 2 : 0)).padStart(2, '0')}:30:00.000Z`,
    clubId: pick(clubs).id,
    side,
    sets,
    me: { level: r2(me), reliability: Math.round(clamp(78 + i * 0.15, 0, 96)) },
    partner: { playerId: pId, level: partnerLevel, reliability: rel() },
    opp1: { playerId: o1Id, level: o1, reliability: rel() },
    opp2: { playerId: o2Id, level: o2, reliability: rel() },
    levelAfter: chance(0.25) ? level : null,
    strengths: ticked ? someShots(Math.floor(between(1, 4))) : [],
    toImprove: ticked ? someShots(Math.floor(between(1, 4))) : [],
    focus: ticked && chance(0.7) ? { shot: pick(SHOTS), rating: chance(0.85) ? Math.ceil(between(0, 5)) || 1 : null } : null,
    notes: chance(0.08) ? pick(['Windy, lots of lobs', 'Late finish, tired legs', 'Opponents very strong at the net']) : '',
    source: 'practice',
  };
});

// Gaps on purpose, to test "left out" counts: no side (like past matches), missing levels.
for (const i of [3, 11, 19, 27, 35, 43, 51, 59]) matches[i].side = null;
for (const i of [14, 66]) matches[i].me.level = null;
for (const i of [22, 48, 80]) matches[i].opp2.level = null;
matches[90].partner.reliability = null;

// A level after that differs from the next level before (a friendly that counted in between).
matches[100].levelAfter = r2((matches[101].me.level ?? 5) + 0.02);

const backup = {
  version: VERSION,
  savedAt: '2026-12-02T18:00:00.000Z',
  settings: { ...DEFAULT_SETTINGS, lastBackupAt: '2026-10-20T20:00:00.000Z' }, // 10+ matches since → nudge shows
  clubs,
  players,
  matches,
};

const problems = checkBackup(backup);
if (problems.length) {
  console.error('Not written, the file has problems:\n- ' + problems.join('\n- '));
  process.exit(1);
}
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(backup, null, 2) + '\n');
console.log(`Wrote ${outPath}: ${matches.length} matches, ${dates[0]} to ${dates.at(-1)}.`);
