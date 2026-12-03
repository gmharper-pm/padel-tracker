// Working out one match (spec, Rules): result, game share, opponent and partner strength.
// Pure functions: nothing here is stored, so changing a setting or editing a match updates everything.

// Rounds to 2 decimals, halves away from zero (0.255 → 0.26, −0.255 → −0.26). Every level comparison
// goes through this. The tiny nudge undoes computer arithmetic: 5.19 − 4.94 comes out as 0.2500000000000009
// and a true 0.255 as 0.25499999…, so without it a 0.25 gap could read "stronger" and a 0.255 gap "same".
export const r2 = (n) => (Math.sign(n) * Math.round(Math.abs(n) * 100 + 1e-7)) / 100 || 0

// A set is won by whoever has more games; an equal set (e.g. 6-6 left unfinished) counts for neither.
export function setsWon(sets) {
  let mine = 0
  let theirs = 0
  for (const [a, b] of sets) {
    if (a > b) mine++
    else if (b > a) theirs++
  }
  return { mine, theirs }
}

// More sets won = win, fewer = loss, equal = tie.
export function result(match) {
  const { mine, theirs } = setsWon(match.sets)
  return mine > theirs ? 'win' : mine < theirs ? 'loss' : 'tie'
}

// Games across all sets. For a group of matches, add these up before dividing.
export function games(match) {
  let mine = 0
  let total = 0
  for (const [a, b] of match.sets) {
    mine += a
    total += a + b
  }
  return { mine, total }
}

// Games I won ÷ all games played, as a fraction (0.29), or null if no games.
export function gameShare(match) {
  const { mine, total } = games(match)
  return total ? mine / total : null
}

const label = (gap, levelGap) => {
  const g = r2(gap)
  return g > levelGap ? 'stronger' : g < -levelGap ? 'weaker' : 'same'
}
const missing = (v) => v === null || v === undefined
const unreliable = (p, minReliability) => missing(p?.reliability) || p.reliability < minReliability

// Opponents' pair average minus my pair's average. Unsure if a level is missing,
// or my partner or either opponent is under the reliability threshold. My own reliability isn't checked.
export function opponentStrength(match, settings) {
  const { me, partner, opp1, opp2 } = match
  if ([me, partner, opp1, opp2].some((p) => missing(p?.level))) return 'unsure'
  if ([partner, opp1, opp2].some((p) => unreliable(p, settings.minReliability))) return 'unsure'
  const gap = (opp1.level + opp2.level) / 2 - (me.level + partner.level) / 2
  return label(gap, settings.levelGap)
}

// My partner's level minus mine. Unsure if either level is missing or my partner is under the threshold.
export function partnerStrength(match, settings) {
  const { me, partner } = match
  if (missing(me?.level) || missing(partner?.level)) return 'unsure'
  if (unreliable(partner, settings.minReliability)) return 'unsure'
  return label(partner.level - me.level, settings.levelGap)
}

// My partner plays the other side. Null when my side isn't known (past matches).
export function partnerSide(match) {
  return match.side === 'left' ? 'right' : match.side === 'right' ? 'left' : null
}

// Saving a match needs a date, my side and at least one complete set (spec, Rules: Saving a match).
// Returns a list of problems; empty means it can be saved.
export function checkMatch(match) {
  const problems = []
  if (!match.date) problems.push('Pick a date.')
  if (match.side !== 'left' && match.side !== 'right') problems.push('Pick your side.')
  const sets = match.sets || []
  const ok = (g) => Number.isInteger(g) && g >= 0 && g <= 7
  if (!sets.length || !sets.every(([a, b]) => ok(a) && ok(b))) problems.push('Enter at least one set, each score 0–7.')
  else if (sets.length > 3) problems.push('At most 3 sets.')
  return problems
}
