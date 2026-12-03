# Padel tracker: refinements

Decisions from scoping on 2026-11-17, on top of `idea-padel.md`. Goals reworked the same day, then changed after a product review (see the end of this file).

## Goals

1. **How I'm doing overall (everything up to now):** one page showing how my level has changed over time, and the lenses I can look at it through: my side, opponent strength, and partner strength. Playtomic only gives me a small phone chart (all time, last 10, last 5) with no detail, and one match at a time. This is the overview it doesn't have.
2. **How to improve for my next match:** use that picture, plus what I record after each match, to decide what to work on next time. In the first version this means collecting the data from now on. The full "before your next match" box comes once there's enough of it.

### What each lens shows
- **Level change:** how much my level went up or down in those matches. This is the headline number.
- **Game share:** games won ÷ games played. It comes from the set scores, so it needs no extra field, and it tells a close loss apart from 0-6 0-6.
- **Win rate:** wins ÷ all matches, with W / L / T counts.
- Each group shows how many matches it's based on. Groups with **fewer than 20 matches** are greyed out as "few matches": with fewer, a percentage is mostly luck.

### Level change per match
- We don't work out Playtomic's formula. Level change = my level before the next match minus my level before this one. It comes from the level I already log, so there's no extra field.
- Log my level to **two decimals** (5.19, not 5.2), or the changes get lost in rounding.
- A match without my level, or without a next match that has it, is left out of level change.

## First version

### Logging a match
- Competitive matches only (no casual option).
- One side per match: left or right. My partner is always on the other side.
- Club picked from a list. Each club is set as indoor or outdoor once, then filled in automatically. Both are kept as a record only, not a lens, in case I want them later.
- My level and reliability, plus my partner's and both opponents' levels and reliability.
- Set scores (e.g. 6-4 3-6 7-5). The app works out win, loss or tie, and game share.
- After each match:
  - Tick boxes for **strengths** and **to improve**, from the shot list below. Optional.
  - **Focus for this match:** one pick from the shot list (what I set out to work on), and **how well I did it, 1–5**. Optional.

### Opponent strength rule
- Compare my pair's average level with the opponents' pair average (Playtomic compares teams by combined level too).
- All three other players (partner and both opponents) need **70%+ reliability**. Otherwise the match goes to **"unsure"** and isn't labelled stronger or weaker. It still counts for the side lens.
- A gap of **0.25 or less** = about the same. More = stronger or weaker.
- Both numbers can be changed in the app.

### Partner strength rule
- Compare my partner's level with mine: same 0.25 gap, same 70% reliability check on my partner. Stronger / same / weaker / unsure.
- Also shown by which side my partner played. The question it answers: **how much has a weaker partner playing on the left cost me?** Compare level change and game share in those matches with all my other matches.

### Results
- Win, loss and **tie** as three separate groups.

### Dashboard (one page)
- **Overview at the top:** current level and reliability, wins / losses / ties, last 5 matches.
- **Goal 1:**
  - My level over time: full size, with detail I can't see on my phone.
  - Lenses: level change, game share and win rate by my side, by opponent strength (stronger / same / weaker / unsure), and by partner strength, with partner strength split by my partner's side.
- **Goal 2:**
  - A simple count of the shots ticked most as strengths and as to improve.
  - Focus picks so far, with the average 1–5 rating for each.
  - No month-by-month trends yet: this data only starts from 2026-11-17.

### Data
- Used on my laptop only.
- Saved in the browser, plus a **save a backup file** button.
- Past matches (~400 in Playtomic) loaded from the data export. Missing details are OK: a match is left out of a chart it can't count towards.
- **Check the export before building the dashboard.** If it has no sides or pre-match levels, the lenses have no history behind them.

### Shot list
- **From the back:** forehand groundstroke, backhand groundstroke, lob, chiquita, bajada
- **At the net:** forehand volley, backhand volley, bandeja, vibora, smash (flat)
- **Start of the point:** serve, return of serve
- **Not a shot:** positioning, communication with partner, choosing the right shot, consistency (fewer unforced errors), footwork and movement, mindset

## Future scope (added while scoping)
- **"Before your next match" box** (where goal 2 is heading): shots to work on lately, my weakest lens (e.g. "left vs stronger pairs"), how my focus ratings are going, current form. Worked out by simple rules once there's a few months of data.
- Shot and focus trends month by month.
- Close losses against higher-rated players with high reliability.
- Results with specific partners (needs a partner name per match).
- Swapping sides during a match.
- Using it on more than one device.
- **Easier match entry (high priority, 2026-11-27).** Logging 9 matches by hand showed it takes too long and is fiddly. The slow parts:
  - Levels to 2 decimals plus reliability for all 4 players. These live on separate Playtomic screens, not the match screen, which only shows 1 decimal.
  - Copying the score, club and names from a screenshot.
  - Typing shots in my own words.

  Ideas, cheapest first:
  - Remember players by name, pre-filling their last level and reliability.
  - Pre-fill my level from the last match.
  - Shots as tap chips, not typing.
  - Read the score, club and names from a dropped-in screenshot.
  - Later: voice entry, or a Playtomic sync.

## Open
- Check whether Playtomic's data export includes match details (sides, opponents, ratings, reliability). This now comes before the dashboard.
- Playtomic doesn't publish its rating formula, so the strength rules are our own.
- **Ratings that don't match how a partner plays** (e.g. 2026-11-15: partner rated "same" at exactly 70%, but in my view he isn't at my level. That's a point about his rating, not a claim that it's why we lost). Once past matches are loaded, check whether the ratings show it before either adding a "how did my partner play?" field (subjective) or raising the 70% reliability threshold (puts more matches in "unsure"). Until then, note it in the match notes.

## Changes after the product review (2026-11-17)
- Added game share to every lens; level change is now the headline number.
- Added the partner strength lens, split by my partner's side.
- Added the focus pick + 1–5 rating. Shot ticks stay: mood affects them, but they record what I noticed.
- Cut the monthly win-rate chart: matchmaking keeps me near 50%, so it says little.
- Cut the club and indoor/outdoor lenses: club also stands in for who I play with, the time of day and the court, so it says little on its own. Club and indoor/outdoor stay as a record.
- "Few matches" cut-off raised from 5 to 20.
