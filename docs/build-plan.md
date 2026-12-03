# Build plan: padel tracker

2026-12-02. Same shape as the sustainability-challenges build plan. Spec gaps settled the same day (below).

## Context
Build from `docs/specs/2026-12-02.md` (with `CONTEXT.md`, `DESIGN.md`, `docs/stack.md`, ADR 0001). That spec replaces `spec-draft.md` (v0.4, 17 Nov), which still says "one HTML file, no dependencies, no players". Where they differ, the 2 Dec spec wins; a few useful details from the draft are carried over below and marked *(from draft)*.

Goal: a laptop-only React app, no server. Log a competitive match in under a minute, mostly with taps; see on one Dashboard page how I'm doing (level over time + lenses by side, opponent strength, partner strength) and what I tick after matches (shots, focus).

## Data: what the app runs on before the Playtomic export
- **Practice matches** (`padel-tracker/test-data/practice-backup.json`): ~120 made-up matches over 12 months, made by a small script with a fixed seed so it's the same every time. Covers: both sides, 4 clubs (indoor and outdoor), wins, losses, 3+ ties, every strength label for opponents and partners, 25+ "weaker partner on the left", some blanks (no levels, no reliability, no names), ~30 with "level after", ~15 with ticks and focus, 20 recurring player names. Loaded with Restore. Never mixed with real data.
- **Your 10 real matches** (`matches.csv` → `padel-tracker/data/real-backup.json`): converted once by a script. "Level after match: 5.23" in notes becomes `levelAfter`; clubs created from the club column. No names in the CSV, so names stay blank (fill them in on the Matches tab if you want).
- **Playtomic export:** not part of this build. When it arrives (follow-up 10 Dec), a separate one-off task: say what's in it, then convert it plus a fresh backup into one file (spec, Data).

## Spec review: gaps settled
All 8 recommendations accepted by George, 2026-12-02.

1. **Lens table columns.** Spec names level change, game share, win rate. Rec *(from draft)*: each row shows level change as total and per match (`+0.12 total, +0.003 per match`), game share (`52% of games`), win rate with counts (`48% (19 W / 18 L / 3 T)`), and n.
2. **"How much has a weaker partner on the left cost me?"** Rec *(from draft)*: one line under the partner × side table: `Weaker partner on the left: −0.21 over 34 matches; −0.006 per match vs +0.002 otherwise.`
3. **0.25 exactly.** Rec *(from draft)*: round the gap to 2 decimals before comparing, so 0.25 is "same" (stops 5.35 − 5.10 = 0.2500000001 turning "stronger"). 70% exactly passes.
4. **Few-matches cut-off (20):** spec lets you change 0.25 and 70%, not 20. Rec: add it to the same Settings box; costs nothing.
5. **Matches with no side** (past matches): left out of the side lens *and* the partner × side split, but in partner strength overall. Rec: show "x matches left out" under any lens that dropped some *(from draft)*.
6. **Merging players:** if a merge puts the same person twice in one match (e.g. "Matej" partner, "matej 2" opponent), Rec: block that merge and list the matches.
7. **Hosting.** stack.md says Cloudflare; ADR says one laptop. Rec: deploy like sustainability, so the app is a bookmark, not "run a terminal command". The data still never leaves the browser.
8. **Your real data and GitHub.** Real backups will hold player names. Rec: keep `padel-tracker/data/` out of git (`.gitignore`); practice data is fine to commit.

## Build approach (stack.md: Vite + React + Tailwind + shadcn, browser storage, Cloudflare)
Folder: `padel-tracker/app/`.

```
src/
  data/shots.js           the fixed shot list, grouped
  lib/match.js            result, game share, opponent + partner strength (pure functions)
  lib/level.js            level change, current level, chart points
  lib/lenses.js           filter by time, group by lens, sums, n, few-matches, left-out counts
  lib/players.js          search with counts, unique names (Matej 2), rename, merge
  lib/storage.js          save/load, version + migrate, backup download, restore with checks
  state/useStore.js       React state over storage (auto-save)
  screens/Dashboard.jsx, LogMatch.jsx, Matches.jsx, Settings.jsx
  components/TimePills, OverviewTiles, LevelChart, LensTable, ShotCounts, FocusList,
             PlayerField (type-ahead), SetScores, LevelRow, ShotTicks
```

Data-prep scripts sit outside the app, in `padel-tracker/scripts/` (plain Node, no installs), so they don't get in the way of creating the app folder in step 2:
- `backup-format.mjs`: the backup file format (written out at the top), the shot list, and `checkBackup()`, which Restore will reuse.
- `make-practice.mjs`: builds `test-data/practice-backup.json`.
- `csv-to-backup.mjs`: converts `matches.csv` into `data/real-backup.json` (git-ignored).

- **Rules live in `lib/`, tested with Vitest.** Screens only display what `lib/` works out.
- **Level chart:** shadcn's chart component (built on Recharts) for the hover box and time filtering. Lime line with lime fade, current level dot, per DESIGN.md.
- **Look:** navy background, Barlow / Barlow Condensed, lime for good, red for bad, 40% opacity for few matches. Laptop width only (1280px+).

## Engineering critique (and what the plan does about it)
- **Store facts, work out the rest.** Save only what you type; result, strength, level change and current level are worked out each time. Changing 0.25 to 0.2 updates everything, nothing goes stale. (Spec says this; the code keeps to it.)
- **Players by id, not by name.** Each match points to a player id. Rename = change one record; merge = repoint ids. Name search ignores capitals.
- **Order of matches** decides level change. Sort by date, then by when it was saved, so two matches on one day stay in order.
- **Decimals.** Levels stored as numbers, every comparison and display rounded to 2 decimals in one helper.
- **Browser storage can be lost** (cleared site data, a new browser). Ask the browser to keep it (`navigator.storage.persist()`), plus the backup nudge after 10 matches.
- **Restore is the only way data comes in**, so it must be strict: check the file's version and shape, show match count and date range, confirm, then replace. A bad file changes nothing.
- **Size:** 400+ matches is ~300 KB, well inside browser limits. Dashboard sums are instant at this size; no need for caching.
- **Scope check:** shadcn only for tabs, dialog, buttons, inputs, chart. No other libraries.

## Testing
- **Unit (Vitest):** every rule in the spec's Rules section, using its own examples (list under Verification).
- **End-to-end (Playwright),** against a production build, each screen step adds its tests:
  1. Log the 15 Nov match with taps → Loss, 29%, opponents Same, partner Same, live before saving.
  2. Save with only date, side, 6-3 6-4 → Win, 63%, opponents Unsure.
  3. Type "mat" → existing names with counts; pick one; old levels not filled in.
  4. Matches: edit a score, fill in "level after", delete with confirm.
  5. Restore practice file → every Dashboard section filled; time pills change the numbers and the chart.
  6. Settings: gap 0.25 → 0.2 moves 15 Nov opponents to Stronger without re-saving; rename and merge a player.
  7. Back up → delete all → Restore → same data. Reload → still there.

## Steps (in order, stop after each for you to check in the browser)
1. **Data prep:** `make-practice.mjs` + `csv-to-backup.mjs`, and the two backup files. You check the 10 real rows. *Done 2026-12-02: 118 practice matches (Dec 2025–Nov 2026), 10 real.*
2. **Scaffold:** Vite + React + Tailwind + shadcn, fonts, DESIGN.md colours, three tabs + menu. Commit (with your OK). *Done 2026-12-02: same setup and versions as sustainability-challenges; screens are placeholders naming the step that fills them; dev server "padel-tracker" on port 5175.*
3. **Logic + unit tests:** `match`, `level`, `lenses`, `players`, `storage`. Playwright set up here. *Done 2026-12-02: 69 unit tests (the spec's examples, plus the practice data against step 1's hand count), 2 browser tests. The file format moved into the app (`src/lib/format.js`, shot list in `src/data/shots.js`); the scripts import it from there. Rounding works in exact hundredths, halves away from zero: a 0.255 gap is 0.26 (stronger).*
4. **Log match + Matches:** the form with live result and strengths, player type-ahead, clubs ("+ New club"), shot ticks and focus; Matches list with names, edit, delete, level after. *Done 2026-12-02: one form for logging and editing (`components/MatchForm.jsx`, rules in `lib/draft.js`), live result panel, set scores and side by tap, store auto-saves to the browser (`state/useStore.js`). Matches: newest first, level after typed straight into the list, delete behind "are you sure?". Small calls made: the club starts as last match's club; players no longer in any match are dropped; "5,22" works as well as "5.22". 79 unit tests, 7 browser tests (plan tests 1–4 plus + New club).*
5. **Settings + backup/restore:** moved up from the end so the practice data can be loaded for the Dashboard. Rule numbers, clubs, rename/merge players, save and restore. *Done 2026-12-02: rule numbers save on Enter or leaving the box; clubs can be added, renamed, switched indoor/outdoor, and removed only if no match uses them; players can be found, renamed and merged (a clash lists the matches). Menu "Save a backup" downloads straight away; Restore checks the file, shows matches, dates, players and clubs, then asks before replacing. Added "Delete all data" (behind a confirm) for plan test 7. 84 unit tests, 9 browser tests.*
6. **Dashboard, part 1:** time pills, overview tiles, level-over-time chart with hover. *Done 2026-12-02: pills default to All and stay set while switching tabs; overview = current level (always over all matches), win rate with W/L/T, game share, level change in the period, last 5 matches; chart = soft lime line with fade, one point per match, current-level dot, start/low/high/now, hover box with date, result and score, my level, pair vs opponents, level change. shadcn chart added Recharts (its unused card file removed). 89 unit tests, 10 browser tests.*
7. **Dashboard, part 2:** the three lenses + partner × side and its comparison line, few-matches greying, left-out counts, shots and focus, backup nudge. *Done 2026-12-02: side, partner strength and opponent strength tables, then partner strength × my partner's side full width with the weaker-partner-on-the-left line under it; rows under the cut-off at 40%; "x matches left out: no side". "What to work on": top 6 strengths and to improve with counts and bars, focus picks with times and average rating. Backup nudge beside the time pills, with a Save a backup link that clears it. Placeholder component removed. 89 unit tests, 11 browser tests.*
8. **Real data + deploy:** restore your 10 real matches, a polish pass, then Cloudflare (with your OK). *Done 2026-12-02: real backup checked in a throwaway browser (current level 5.22, 5 W / 5 L, opponents 4 same / 5 unsure / 1 weaker). Polish: the tab asks before closing with a half-typed match. Live at https://padel-tracker.ecosteps.workers.dev (`npm run deploy` in app/). Still to do by George: on the live site, Menu → Restore from backup → `padel-tracker/data/real-backup.json`.*

## Verification
- `npm test`, the spec's own examples:
  - 3-6 2-6 = Loss, 29%; 6-4 3-6 7-5 = Win; 6-4 4-6 = Tie and counts in the win-rate total.
  - 15 Nov: opponents gap 0.24 → Same; partner −0.12 at exactly 70% → Same. 17 Nov: opponent at 54% → Unsure.
  - Level change: 1 Dec 5.26 → after 5.22 = −0.04; 26 Nov no after, next 5.26, this 5.29 = −0.03; latest match with no after = none.
  - Current level = newest level after, else level before the latest match.
  - "Matej" exists → new one is "Matej 2"; "matej" finds "Matej".
  - Few matches: a group of 12 is greyed; changing the cut-off updates it.
- In the browser pane at 1280px: log a match, restore practice data, read the whole Dashboard, check the weaker-partner-on-the-left line against a hand count from the practice file.
- Back up → Delete all → Restore brings everything back; data survives closing the browser.

## Open (unchanged from the spec)
- What the Playtomic export contains (10 Dec). The Dashboard may need rework once it's seen.
- Ratings that don't match how a partner plays: check once past matches are in.
