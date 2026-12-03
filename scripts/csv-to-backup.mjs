// One-off: turn matches.csv (the real matches logged so far) into a backup file to load with Restore.
// Usage: node scripts/csv-to-backup.mjs [matches.csv] [data/real-backup.json]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION, DEFAULT_SETTINGS, checkBackup } from '../app/src/lib/format.js';

const here = dirname(fileURLToPath(import.meta.url));
const inPath = resolve(process.argv[2] || `${here}/../matches.csv`);
const outPath = resolve(process.argv[3] || `${here}/../data/real-backup.json`);

const [header, ...rows] = readFileSync(inPath, 'utf8').trim().split(/\r?\n/);
const cols = header.split(',');

const num = (v) => (v === '' || v == null ? null : Number(v));
const list = (v) => (v ? v.split(';').map((s) => s.trim().toLowerCase()).filter(Boolean) : []);
const person = (r, who) => ({ playerId: null, level: num(r[`${who}_level`]), reliability: num(r[`${who}_reliability`]) });

const clubs = [];
const clubId = (name, inOut) => {
  let c = clubs.find((x) => x.name === name);
  if (!c) clubs.push((c = { id: `c_${clubs.length + 1}`, name, indoor: inOut === 'indoor' }));
  return c.id;
};

const matches = rows.map((line, i) => {
  // No field in matches.csv contains a comma, so a plain split is enough.
  const cells = line.split(',');
  const r = Object.fromEntries(cols.map((c, j) => [c, cells[j] ?? '']));

  // "Level after match: 5.23" in the notes becomes levelAfter and is taken out of the notes.
  let notes = r.notes.trim();
  let levelAfter = null;
  const after = notes.match(/level after match:\s*([\d.]+)/i);
  if (after) {
    levelAfter = Number(after[1]);
    notes = notes.replace(after[0], '').trim();
  }

  return {
    id: `m_real_${String(i + 1).padStart(3, '0')}`,
    date: r.date,
    savedAt: `${r.date}T21:00:00.000Z`,
    clubId: clubId(r.club, r.indoor_outdoor),
    side: r.my_side || null,
    sets: r.set_scores.split(/\s+/).map((s) => s.split('-').map(Number)),
    me: { level: num(r.my_level), reliability: num(r.my_reliability) },
    partner: person(r, 'partner'),
    opp1: person(r, 'opp1'),
    opp2: person(r, 'opp2'),
    levelAfter,
    strengths: list(r.strengths),
    toImprove: list(r.to_improve),
    focus: r.focus_shot ? { shot: r.focus_shot.toLowerCase(), rating: num(r.focus_rating) } : null,
    notes,
    source: 'manual',
  };
});

const backup = { version: VERSION, savedAt: new Date().toISOString(), settings: { ...DEFAULT_SETTINGS }, clubs, players: [], matches };

const problems = checkBackup(backup);
if (problems.length) {
  console.error('Not written, the file has problems:\n- ' + problems.join('\n- '));
  process.exit(1);
}
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(backup, null, 2) + '\n');
console.log(`Wrote ${outPath}: ${matches.length} matches, ${clubs.length} clubs.`);
