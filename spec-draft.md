# Padel tracker: product spec

Status: draft v0.4, 2026-11-17 (after product review: game share, partner strength, focus rating; club and indoor/outdoor lenses and monthly win rate cut). For a coding agent building the first prototype.
Sources: `idea-padel.md` (the why), `refinements.md` (scoping decisions), `matches.csv` (data format and a real sample row). If this spec and those files disagree, ask George; don't guess.

---

## 0. Before building the dashboard

Check what George's Playtomic data export contains (section 7). If it has no sides or pre-match levels, the ~400 past matches can't feed the lenses, and the dashboard will be near-empty for months. Tell George what's there before building steps 3–4 of section 10.

## 1. What we're building

A single-user web app that tracks George's competitive padel matches. It shows on one page how he's doing overall, and helps him work out what to improve for his next match.

- **User:** George, a regular player (Playtomic level ~5.2), on his laptop.
- **Goal 1, how I'm doing overall (everything up to now):** level over time in detail (Playtomic only has a small phone chart), and the lenses to look at it through: level change, game share and win rate by my side, opponent strength and partner strength.
- **Goal 2, improving for the next match:** collect what George does well, needs to improve and focused on after each match. In this prototype: shot tick-boxes, a focus pick with a 1–5 rating, and running counts. A "before your next match" box comes later, once there's data (section 11).
- **Success for the prototype:** George's past matches are loaded, he can log a new match quickly, and he can read goal 1 off one dashboard page without opening anything else.

## 2. Hard constraints

- **Front end only.** Runs entirely in the browser. No back end, no accounts, no API calls, no analytics, no external services.
- **One file to start:** `padel-tracker/index.html` with HTML, CSS and JavaScript inline. Plain JavaScript, no framework, no build step. Opening the file in a browser must be enough to run it.
- **No dependencies.** Draw charts with inline SVG. (If charts get painful, stop and ask before adding a library.)
- **Desktop/laptop first.** Must work in current Chrome and Safari at 1280px+. Phone layout is not required.
- **Data saved in the browser** (`localStorage`), plus backup/restore to a file.
- **Don't touch other files** in this folder except `index.html` and a new `sample-backup.json` for testing (section 9).

## 3. Screens

Three views, switched by tabs at the top: **Log match**, **Dashboard**, **Matches**. A small **Settings** panel (gear icon) holds thresholds, clubs and backup/restore.

### 3.1 Log match (default view)

Designed for speed: mostly taps, few typed fields. Top to bottom:

| Field | Input | Rules |
|---|---|---|
| Date | Date picker | Defaults to today. |
| Club | Buttons, one per saved club, plus "+ New club" | New club asks for name and indoor/outdoor once, then saves it. Indoor/outdoor is shown next to the chosen club, not asked again. Both are a record only, not a dashboard lens (kept for later use). |
| My side | Two buttons: Left / Right | Required. My partner is on the other side. |
| Set scores | Up to 3 sets, each two number inputs (mine–theirs), 0–7 | At least 1 set. Sets 2 and 3 optional. Tiebreak scores are **not** needed. |
| Result | Shown, not entered | Worked out live (section 5.1): "Win", "Loss" or "Tie", plus game share. |
| Levels | Four rows: Me, Partner, Opponent 1, Opponent 2. Each: level (0.00–7.00, step 0.01) and reliability (0–100%) | Levels are **before the match**. "Me" pre-fills from the last saved match. The others start empty. My level is entered to two decimals (e.g. 5.19); level change (section 5.4) depends on it. |
| Opponent strength | Shown, not entered | Worked out live (section 5.2), with the two pair averages. |
| Partner strength | Shown, not entered | Worked out live (section 5.3). |
| Strengths | Tick boxes, shot list (section 6), grouped | Optional. |
| To improve | Same tick boxes, second column | Optional. A shot can be ticked in both. |
| Focus | One pick from the shot list, plus "How well did I do it?" 1–5 buttons | Optional. The rating needs a focus; a focus can be saved without a rating. |
| Notes | One-line text | Optional. |

- **Save** button: validates required fields (date, side, at least one complete set), saves, shows a short confirmation, clears the form (keeping date, club and my level/reliability).
- Missing levels or reliability are allowed on save; the match then counts as "unsure" for strength and is left out of level change if my level is missing.

### 3.2 Dashboard

One page, top to bottom. Every number shows its sample size (n). Groups with **fewer than 20 matches** are greyed out with "few matches" (the cut-off is in Settings).

**Overview** (a row of tiles at the top):
1. Current level and reliability (from the latest match).
2. Wins / losses / ties, win rate and game share.
3. Last 5 matches: date, result, score, level change.

**Goal 1, how I'm doing overall:**

4. **My level over time:** full-width line chart, one point per match (x = date, y = my level), with start, lowest, highest and current marked. Hovering a point shows that match (date, score, opponents' average, level change). Zoom by date range: All / Last 12 months / Last 3 months / custom.
5. **Lenses:** one table per lens. Each row shows, in this order:
   - **Level change:** total and average per match, e.g. `+0.12 total, +0.003 per match`. Gains and losses in different colours.
   - **Game share:** e.g. `52% of games`.
   - **Win rate:** e.g. `48% (19 W / 18 L / 3 T)`.
   - **n**, the number of matches.

   The lenses:
   - **By my side:** Left, Right.
   - **By opponent strength:** Stronger, Same, Weaker, Unsure.
   - **By partner strength:** Stronger, Same, Weaker, Unsure.
   - **By partner strength × partner's side:** e.g. "Weaker partner on the left" vs "Weaker partner on the right". Under it, one line comparing the "weaker partner on the left" row with all other matches. Example: `Weaker partner on the left: −0.21 over 34 matches; average −0.006 per match vs +0.002 otherwise.`

**Goal 2, improving for the next match:**

6. **Shots:** two lists, "Most ticked as strength" and "Most ticked to improve", each shot with its count.
7. **Focus:** each shot picked as a focus, with how many times and its average 1–5 rating.
8. Until 5 matches have ticks or a focus, show "Fill these in after each match to build this up". No month-by-month trends yet: this data only starts from 2026-11-17.

**Filter:** a date range (All time / Last 3 months / Last 12 months / custom) applies to everything except "level over time", which has its own zoom.

Matches missing the data a lens needs are left out of that lens only (e.g. no side → not in "by side"; no level change → not in the level change column, but still in game share and win rate). Show "x matches left out" under any lens that dropped some.

### 3.3 Matches

- Table of all matches, newest first: date, club, side, score, result, game share, level change, opponent strength, partner strength.
- Click a row to **edit** it (opens the log form filled in) or **delete** it (with a confirm). Needed to fix typos and gaps in past matches.

### 3.4 Settings

- **Strength rules:** level gap (default 0.25), minimum reliability (default 70%), "few matches" cut-off (default 20). Changing them updates the dashboard immediately. The gap and reliability apply to both opponent and partner strength.
- **Clubs:** list with name and indoor/outdoor; rename, change indoor/outdoor, delete (only if no matches use it).
- **Save a backup file** and **Restore from backup** (section 8).
- **Delete all data**, with a typed confirmation.

## 4. Data model

Stored in `localStorage` under one key, `padelTracker.v1`, as JSON:

```json
{
  "version": 1,
  "settings": { "levelGap": 0.25, "minReliability": 70, "minMatches": 20 },
  "clubs": [ { "id": "c1", "name": "Padelarium Gavá", "indoor": true } ],
  "matches": [
    {
      "id": "m_1731700000000",
      "date": "2026-11-15",
      "clubId": "c1",
      "side": "right",
      "sets": [[3, 6], [2, 6]],
      "me":       { "level": 5.22, "reliability": 94 },
      "partner":  { "level": 5.1,  "reliability": 70 },
      "opp1":     { "level": 5.1,  "reliability": 92 },
      "opp2":     { "level": 5.7,  "reliability": 95 },
      "strengths": ["bandeja"],
      "toImprove": ["backhand volley", "positioning"],
      "focus": { "shot": "lob", "rating": 2 },
      "notes": "",
      "source": "manual"
    }
  ]
}
```

- `sets`: each pair is [my games, their games].
- `indoor` lives on the club, not the match. It's stored but not used on the dashboard yet.
- Result, game share, opponent strength, partner strength and level change are **worked out when needed, never stored**, so changing a setting or editing a match updates everything.
- Any field except `id`, `date` and `sets` may be `null` (past matches with missing details). `focus` may be `null`, or have `rating: null`.
- `level` values are the player's level **before** the match.
- `source`: `"manual"` or `"import"`.

## 5. Rules

### 5.1 Result and game share

- Count sets won by each side (a set is won by whoever has more games in it; an equal set, e.g. 6-6 left unfinished, counts for neither).
- More sets won = **Win**, fewer = **Loss**, equal = **Tie** (e.g. 6-4 4-6 with no third set).
- **Win rate = wins ÷ all matches** (ties count in the total). Always show W / L / T counts beside it.
- **Game share = my games ÷ all games**, across all sets. For a group of matches, add up the games first, then divide (don't average the per-match percentages). E.g. `3-6 2-6` = 5 ÷ 17 = 29%.

### 5.2 Opponent strength

```
myPair  = (me.level + partner.level) / 2
oppPair = (opp1.level + opp2.level) / 2
gap     = oppPair - myPair

if any of partner, opp1, opp2 has reliability < minReliability, or any level is missing → "Unsure"
else if gap >  levelGap → "Stronger"
else if gap < -levelGap → "Weaker"
else                      → "Same"
```

- My own reliability is not part of the check.
- Compare with a small tolerance (round the gap to 2 decimals) so 0.25 counts as "Same", not "Stronger".
- Reliability exactly 70 passes.
- "Unsure" matches still count in the side lens.

### 5.3 Partner strength

```
gap = partner.level - me.level

if partner.reliability < minReliability, or either level is missing → "Unsure"
else if gap >  levelGap → "Stronger"
else if gap < -levelGap → "Weaker"
else                      → "Same"
```

- Same rounding and tolerance as 5.2.
- Partner's side = the opposite of `side`.

### 5.4 Level change

We don't model Playtomic's rating formula. We only read the difference in the level George logs.

```
sort matches by date, then by id (for two on one day)
levelChange(match) = me.level of the next match − me.level of this match
```

- `null` (left out of level change) if this match or the next has no `me.level`, or it's the latest match.
- Round to 2 decimals. Show with a sign: `+0.04`, `−0.03`, `0.00`.
- A lens's level change = the sum (and the average) of its matches' level changes.
- Known limit: a match George didn't log (e.g. a friendly that counted) has its change added onto the logged match before it.

## 6. Shot list

Fixed in the first version. Used for strengths, to improve and focus. Show grouped, in this order:

- **From the back:** forehand groundstroke, backhand groundstroke, lob, chiquita, bajada
- **At the net:** forehand volley, backhand volley, bandeja, vibora, smash (flat)
- **Start of the point:** serve, return of serve
- **Not a shot:** positioning, communication with partner, choosing the right shot, consistency (fewer unforced errors), footwork and movement, mindset

Store shots by these exact names (lowercase).

## 7. Past matches (one-off load, not an app feature)

**No import screen in the app.** George needs his ~400 past Playtomic matches loaded once, and the app is for him alone, so an import feature isn't worth building.

Instead, as a separate one-off task once his Playtomic data export arrives (contents unknown yet), and **before** the dashboard is built:

1. Look at what the export contains and tell George which fields are there and which are missing (side, partner, opponents' levels, reliability, pre-match levels).
2. Convert it into a backup file in the section 4 format (`source: "import"`, missing fields `null`, clubs created from the data, indoor/outdoor asked once per club).
3. George loads it with **Restore from backup** (section 8).

This keeps the app simple and means the backup format is the only file format the app reads. Don't build this conversion as part of the prototype.

## 8. Backup and restore

- **Save a backup file:** downloads the whole JSON from section 4 as `padel-tracker-backup-YYYY-MM-DD.json`.
- **Restore from backup:** pick a backup file, show what it contains (match count, date range), confirm, then replace all current data.
- Show "last backup: date" in Settings, and a gentle nudge on the dashboard if there are 10+ matches since the last backup.

## 9. Test data and checks

Create `sample-backup.json` in the section 4 format (~80 made-up matches, plus the real row from `matches.csv`, with my level to two decimals) covering: both sides, 3+ clubs (indoor and outdoor), wins, losses and at least two ties, a mix of stronger/same/weaker/unsure opponents and partners, at least 20 matches with a weaker partner on the left, some `null` fields, some focus picks and ratings, and dates across 8+ months. Load it with Restore to test the dashboard.

The prototype is done when all of these pass:

1. The real row (`2026-11-15, Padelarium Gavá, right, 3-6 2-6`, levels 5.2/5.1 vs 5.1/5.7, partner reliability 70) shows as **Loss**, game share **29%**, opponents **Same** (gap exactly 0.25, partner reliability exactly 70), partner **Same** (gap −0.1).
2. `6-4 4-6` is a **Tie** and counts in the win-rate total; `6-4 3-6 7-5` is a **Win**.
3. Any match with an opponent at 69% reliability is **Unsure** for opponent strength; a partner at 69% is **Unsure** for both.
4. Changing the gap to 0.2 moves the real row's opponents to **Stronger** without re-saving it.
5. Two matches in a row with my level 5.22 then 5.19: the first shows level change **−0.03**, the second (latest) shows none. A match with no `me.level` is left out of level change but still counts for game share and win rate.
6. Restoring `sample-backup.json` fills every dashboard section, and matches with `null` fields are left out only of the lenses that need them.
7. Every lens row shows n, and rows under 20 matches are greyed out.
8. The "weaker partner on the left" comparison line shows and matches a hand count from the sample data.
9. Data is still there after closing and reopening the browser.
10. Backup → Delete all data → Restore brings everything back.

## 10. Build order

Build in this order and stop after each step so George can check it in the browser:

1. Log form + save to `localStorage` + Matches list (with edit/delete).
2. Result, game share, strength and level change rules, shown live in the form and in the Matches list.
3. Dashboard: overview tiles and level over time. *(Check the export first, section 0.)*
4. Dashboard: the lenses, then shots and focus.
5. Backup/restore and `sample-backup.json` (move earlier if needed to test the dashboard with data).
6. Settings and polish.

## 11. Out of scope for this prototype

The "before your next match" box (shots to work on, weakest lens, focus ratings, current form: goal 2's target once there's data), shot and focus trends by month, monthly win rate, club and indoor/outdoor lenses, close losses against stronger reliable players, results with specific partners (needs partner names), swapping sides mid-match, voice input, reading Playtomic screenshots, video analysis, shareable profile card, more than one device (beyond the backup file), automatic Playtomic sync, casual matches, phone layout, editing the shot list, an in-app import screen, more dashboard filters.

## 12. Decisions (2026-11-17)

1. **Past matches:** the Playtomic export has been requested; its contents are unknown. No import feature in the app: a one-off conversion to a backup file once it arrives (section 7), checked before the dashboard is built.
2. **My level:** the level **before** the match, to two decimals.
3. **Ties:** included in the win-rate total (wins ÷ all matches).
4. **Goals:** goal 1 = the one-page overview of everything so far (level over time, plus lenses); goal 2 = using that to improve for the next match.
5. **Level change per lens:** taken from the difference in George's own logged level between matches. No new field, and no attempt to model Playtomic's formula.
6. **After the product review:**
   - Added game share and the partner strength lens (including partner strength × side).
   - Added the focus pick + 1–5 rating, and kept shot ticks.
   - Cut monthly win rate and the club and indoor/outdoor lenses. Club and indoor/outdoor are still recorded, for possible later use.
   - Shot trends deferred: ticks only start from 2026-11-17.
   - "Few matches" cut-off raised from 5 to 20.
