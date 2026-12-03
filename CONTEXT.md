# Context: padel tracker

The words used in this app, and what each one means. Settled in scoping (2026-11-17) and grilling (2026-12-02).

- **Match:** one competitive Playtomic match I played. Casual matches aren't logged.
- **Side:** where I played, left or right. My partner is on the other side.
- **Level:** a player's Playtomic level before the match. Mine is logged to two decimals.
- **Player:** someone I've played with or against, stored by a unique name (a second Matej is "Matej 2"). The app counts how often each was my partner and my opponent. Players can be renamed or merged in Settings; there's no players page.
- **Reliability:** Playtomic's % for how sure it is of a player's level.
- **Level after:** my level after a match, optional, filled in once Playtomic updates it (within a day).
- **Current level:** the newest level after I've entered, or my level before the latest match until then.
- **Level change:** my level after minus my level before. If level after is empty: my level before the next match minus my level before this one. Worked out, never typed.
- **Game share:** games I won ÷ all games played, across all sets.
- **Win rate:** wins ÷ all matches, ties included in the total.
- **Opponent strength:** Stronger, Same, Weaker or Unsure, from the gap between the two pairs' average levels (more than 0.25 = stronger or weaker).
- **Partner strength:** Stronger, Same, Weaker or Unsure, from my partner's level minus mine (same 0.25 gap).
- **Unsure:** a strength label for when someone in the check is under 70% reliability, or a level is missing.
- **Past match:** a match loaded once from Playtomic's data export. It has no side, so it's left out of the side lens but counts everywhere else.
- **Lens:** a way of splitting my matches (by side, opponent strength, partner strength) to compare level change, game share and win rate.
- **Few matches:** a lens group with fewer than 20 matches. Shown greyed out.
- **Shot list:** the fixed list of shots and non-shots I tick after a match.
- **Strengths / To improve:** shots from the shot list I ticked after a match.
- **Focus:** the one thing from the shot list I set out to work on in a match, with how well I did it, 1–5.
