---
name: Floodlight on navy
colors:
  background: "#0b1620"
  surface: "#16222d"
  line: "#24323e"
  track: "#26333f"
  text: "#ededed"
  muted: "#8a8a8a"
  lime: "#d7ff1e"
  red: "#ff4d5e"
typography:
  heading: "Barlow Condensed, 700"
  numbers: "Barlow Condensed, 700"
  body: "Barlow, 400 / 600"
  sizes:
    hero-number: 52px
    stat-number: 26px
    app-name: 20px
    section: 15px
    body: 15px
    small: 13px
    label: 12px, uppercase, 0.08em letter spacing
rounded:
  card: 16px
  pill: 999px
  badge: 50%
spacing:
  page: 18px
  between-blocks: 14px
  inside-card: 16px
---

# DESIGN.md: padel tracker

## Overview
A night court under floodlights: deep navy, with one neon lime that picks out what matters, such as your level, a win or a gain. Overall performance sits at the top, the breakdown below it. It should feel sporty and easy to get around, and read at a glance.

## Colors
- **Background `#0b1620`:** the page. Always dark; there's no light version.
- **Surface `#16222d`:** cards and tiles. Never as the page background.
- **Line `#24323e`:** dividers, the tab underline track, pill borders. Never for text.
- **Track `#26333f`:** the empty part of bars. Only inside bars.
- **Text `#ededed`:** headings, numbers, body text.
- **Muted `#8a8a8a`:** labels, sample sizes, secondary text. Never for key numbers.
- **Lime `#d7ff1e`:** wins, gains (▲ +0.04), the chart line and fill, the current-level dot, the selected pill and tab. Use it sparingly, one or two things per view. Never for body text, and never for anything bad.
- **Red `#ff4d5e`:** losses and drops (▼ −0.03) only. Never for decoration or buttons.
- Groups with too few matches are shown at 40% opacity, not in a new colour.

## Typography
Barlow Condensed (bold) for the app name, headings and every number, which gives the sporty scoreboard feel. Barlow for everything else. Small labels are uppercase with wide letter spacing.

## Shapes
Rounded cards (16px) with no borders or shadows. They stand out only by being a lighter navy than the background. Pills are fully round; win/loss badges are circles. Bars are thin and rounded. The level chart is a soft filled line: lime fading to transparent underneath.

## Icons
Few, and thin-line only (the menu is three lines, top right). Use text before an icon wherever possible.

## Do's and don'ts
**Do**
- Put the overall picture (level, win rate, game share, level change) first and the breakdown underneath.
- Use tabs across the top, time filters as pills, and the menu top right.
- Use lime for good and red for bad, every time, so a glance is enough.
- Show the number of matches next to every percentage.

**Don't**
- Use a light or cream background, or a white page.
- Use purple or indigo, or any gradient except the chart's lime fade.
- Use emoji as icons, glows, or bouncing animations.
- Show a grid of identical cards with no clear hierarchy.
- Use lime for more than one or two things on a screen.
