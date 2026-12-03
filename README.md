# Padel Performance Tracker

**Live:** https://padel-tracker.ecosteps.workers.dev (opens empty; your data stays in your browser)

Log your competitive padel matches in a few taps. See on one page where you win and lose: by court side, by partner strength and by opponent strength. Then decide what to work on next.

![Dashboard: current level, win rate, game share and level over time](docs/screenshots/dashboard.png)

![Lenses: results by side, partner strength and opponent strength](docs/screenshots/lenses.png)

![Log match: set scores and players by tap](docs/screenshots/log-match.png)

*Screenshots use generated practice data, not real matches.*

## The problem

I play regularly on Playtomic and want to improve, but I don't know where I'm successful. Do I do better on the left or the right? Against stronger, equal or weaker pairs? With a stronger partner? Playtomic has the scores and ratings, but only match by match. There's no overview, so I can't see if I'm progressing or what to work on.

**Who it's for:** me, for now. A regular player who wants to get better.

## How I built it

1. **Idea**: problem, user, smallest useful version ([idea.md](idea.md))
2. **Grilling**: every term defined precisely, e.g. what counts as "stronger" (a gap over 0.25 in average level) and when a label is "unsure" (any player under 70% rating reliability) ([CONTEXT.md](CONTEXT.md), [refinements.md](refinements.md))
3. **Spec and review**: the spec was reviewed before any code, settling 8 gaps, from rounding edge cases (is a 0.25 gap "same"?) to keeping real player names off GitHub ([docs/build-plan.md](docs/build-plan.md))
4. **Build**: 8 steps with Claude Code, each checked in the browser before moving on
5. **Deploy**: to Cloudflare

## What it does

- **Log a match**: club, side, set scores and four players' levels, mostly by tap. Win/loss and game share are worked out for you.
- **Dashboard**: level over time, plus win rate, game share and level change split by side, partner strength and opponent strength. Groups under 20 matches are greyed out.
- **What to work on**: the shots you tick most as strengths and to improve, and your focus ratings.
- **Backup and restore**: everything lives in the browser, with a backup file to move it.

## How it works

- **Runs entirely in the browser.** There are no accounts and no server ([ADR 1](docs/adr/0001-laptop-only.md)).
- **Stack:** React, Vite, Tailwind, shadcn, Recharts, deployed on Cloudflare Workers ([docs/stack.md](docs/stack.md))
- **Data scripts:** turn a CSV of matches into a backup file the app restores, plus a generator for realistic practice data ([scripts](scripts))
- **Tests:** 89 unit tests (Vitest) on the match, level and lens rules, and 11 browser tests (Playwright)

```bash
cd app && npm install && npm run dev
npm test && npm run e2e
```

Try it with practice data: Menu → Restore from backup → `test-data/practice-backup.json`.

## Next

Import my 400+ past matches from Playtomic's export, then a "before your next match" box. Later, voice or screenshot logging with AI.

---

Built by George Harper, Product Manager in Barcelona, during the *Build Anything with AI* course.
