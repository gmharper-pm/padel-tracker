// Goal 2 (spec, Dashboard): the shots ticked most as strengths and as to improve, and focus picks
// with their average 1–5 rating. No month-by-month trends yet: this data starts on 2026-11-17.
import { useMemo } from 'react'
import { shotCounts, focusSummary, goal2Count } from '@/lib/lenses'
import { capital, matchesText } from '@/lib/display'

const TOP = 6

export default function ShotsFocus({ matches }) {
  const shots = useMemo(() => shotCounts(matches), [matches])
  const focus = useMemo(() => focusSummary(matches), [matches])
  const filled = goal2Count(matches)

  return (
    <section className="grid gap-[14px]" aria-label="Shots and focus">
      <div className="flex items-baseline justify-between">
        <h2 className="font-heading text-section font-bold uppercase tracking-wide">What to work on</h2>
        <span className="text-small text-muted-foreground" data-testid="goal2-count">
          From {matchesText(filled)} with shots or a focus filled in
        </span>
      </div>
      {filled === 0 ? (
        <p className="rounded-card bg-surface p-4 text-muted-foreground">
          Nothing ticked yet. After each match, tick strengths, to improve and a focus under “After the match”.
        </p>
      ) : (
        <div className="grid grid-cols-3 items-start gap-[14px]">
          <ShotList title="Strengths" items={shots.strengths} of={filled} />
          <ShotList title="To improve" items={shots.toImprove} of={filled} />
          <FocusList items={focus} />
        </div>
      )}
    </section>
  )
}

function ShotList({ title, items, of }) {
  const max = items[0]?.n || 1
  return (
    <div className="rounded-card bg-surface p-4" role="region" aria-label={title}>
      <h3 className="mb-3 font-heading text-section font-bold uppercase tracking-wide">{title}</h3>
      {!items.length ? (
        <p className="text-small text-muted-foreground">None ticked.</p>
      ) : (
        <ol className="grid gap-2.5">
          {items.slice(0, TOP).map((s) => (
            <li key={s.shot} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span>{capital(s.shot)}</span>
                <span className="text-small text-muted-foreground"><span className="num text-foreground">{s.n}</span> of {of}</span>
              </div>
              <div className="h-1.5 rounded-full bg-track">
                <div className="h-full rounded-full bg-foreground/70" style={{ width: `${(s.n / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {items.length > TOP && <p className="mt-3 text-small text-muted-foreground">and {items.length - TOP} more</p>}
    </div>
  )
}

function FocusList({ items }) {
  return (
    <div className="rounded-card bg-surface p-4" role="region" aria-label="Focus">
      <h3 className="mb-3 font-heading text-section font-bold uppercase tracking-wide">Focus</h3>
      {!items.length ? (
        <p className="text-small text-muted-foreground">No focus picked yet.</p>
      ) : (
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="label py-1.5 font-normal" />
              <th className="label py-1.5 text-right font-normal">Times</th>
              <th className="label py-1.5 text-right font-normal">Avg rating</th>
            </tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <tr key={f.shot} className="border-b border-line last:border-0">
                <td className="py-1.5 pr-2">{capital(f.shot)}</td>
                <td className="num py-1.5 text-right">{f.times}</td>
                <td className="num py-1.5 text-right">{f.avgRating === null ? '—' : f.avgRating.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
