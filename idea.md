# Idea: padel tracker

## The one line

It tracks my padel matches so I can see how I'm doing overall, on one page, and use that to work out what to improve for my next match.

## Who it's for

Me: a regular padel player who wants to get better.

## The problem

I don't know where I'm successful. I don't know if I do better on the left or the right of the court, against better players, players of the same standard or worse players, at certain clubs, or indoor vs outdoor. Playtomic has some of my data (score, who I played, their ratings), but I have to open each game to see it, and there's no overview. Without that, I can't see if I'm progressing or what to work on.

## What it does

1. Lets me log a competitive match fast, mostly with taps: date, club (indoor or outdoor filled in from the club, kept as a record), my side, the set scores, and the level and reliability of me, my partner and both opponents. It works out win, loss or tie, and the share of games I won, from the score.
2. After each match, lets me tick the shots I did well and the ones to improve, from a preset list, and record the one thing I focused on and how well I did it (1–5).
3. Shows how I'm doing overall, on one page: my current level, wins/losses/ties and last 5 matches; my level over time in detail; and level gained or lost, share of games won and win rate by my side, by opponent strength (stronger, same, weaker, or unsure when someone's reliability is under 70%), and by partner strength. That answers questions like: how much has a weaker partner playing on the left cost me?
4. Helps me improve for my next match: counts the shots I tick most as strengths and to improve, and shows my focus ratings. Later, once there's enough of that data, a "before your next match" box with what to work on.
5. Imports my ~400 past Playtomic matches from a spreadsheet file, remembers everything in the browser on my laptop, and saves a backup file.

## Possible future scope

- A "before your next match" box: shots to work on, my weakest lens, current form.
- Picking out close losses against higher-rated players with high reliability.
- Results with specific partners (by name).
- Swapping sides during a match.
- Saying a match out loud and having the app fill in the fields.
- Sending a screenshot from Playtomic and having it read the match.
- Uploading a clip or video of me playing and having it tell me what I did wrong.
- A shareable profile card.
- My matches on more than one device (for now: the backup file).
- Pulling matches from Playtomic automatically.

## Why it fits

It runs entirely in the browser, with no back end of its own. I enter or import my own matches, they're saved on my laptop, and the dashboard is worked out right there in the app.

The detailed rules (opponent and partner strength, level change, shot list) are in `refinements.md`.
