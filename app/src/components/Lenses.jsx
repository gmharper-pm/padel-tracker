// Goal 1 lenses (spec, Dashboard): level change, game share and win rate by my side, by opponent
// strength, by partner strength, and partner strength split by my partner's side.
import { useMemo } from 'react'
import { cn } from 'cn'
import { bySide, byOpponent, byPartner, byPartnerSide, weakerLeftComparison } from '@/lib/lenses'
import { percent, signed, signed3, matchesText } from '@/lib/display'

const tone = (v) => (v > 0 ? 'text-lime' : v < 0 ? 'text-loss' : '')

export default function Lenses({ matches, changes, settings }) {
  const lenses = useMemo(() => ({
    side: bySide(matches, changes, settings),
    opponent: byOpponent(matches, changes, settings),
    partner: byPartner(matches, changes, settings),
    partnerSide: byPartnerSide(matches, changes, settings),
    weakerLeft: weakerLeftComparison(matches, changes, settings),
  }), [matches, changes, settings])

  return (
    <section className="grid gap-[14px]" aria-label="Lenses">
      <div className="flex items-baseline justify-between">
        <h2 className="font-heading text-section font-bold uppercase tracking-wide">How I’m doing, by lens</h2>
        <span className="text-small text-muted-foreground">Greyed out: fewer than {settings.minMatches} matches</span>
      </div>
      <div className="grid grid-cols-2 items-start gap-[14px]">
        <div className="grid gap-[14px]">
          <LensTable title="By my side" lens={lenses.side} why="no side (past matches)" />
          <LensTable title="By partner strength" lens={lenses.partner} />
        </div>
        <LensTable title="By opponent strength" lens={lenses.opponent} />
      </div>
      <LensTable title="By partner strength and my partner’s side" lens={lenses.partnerSide} why="no side (past matches)" firstCol="Partner">
        <WeakerLeftLine c={lenses.weakerLeft} />
      </LensTable>
    </section>
  )
}

function LensTable({ title, lens, why, firstCol = '', children }) {
  return (
    <div className="rounded-card bg-surface p-4" data-testid="lens" aria-label={title} role="region">
      <h3 className="mb-2 font-heading text-section font-bold uppercase tracking-wide">{title}</h3>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-line">
            {[firstCol, 'Level change', 'Game share', 'Win rate', 'Matches'].map((h, i) => (
              <th key={i} className={cn('label py-2 pr-2 font-normal', i === 4 && 'pr-0 text-right')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lens.rows.map((r) => (
            <tr key={r.key} className={cn('border-b border-line align-top last:border-0', r.few && 'few')} data-testid="lens-row" data-few={r.few || undefined}>
              <td className="py-2 pr-2">{r.label}</td>
              <td className="py-2 pr-2">
                {r.levelN ? (
                  <>
                    <span className={cn('num', tone(r.levelTotal))}>{signed(r.levelTotal)}</span>
                    <span className="text-small text-muted-foreground"> total</span>
                    <div className="text-small text-muted-foreground"><span className="num">{signed3(r.levelAvg)}</span> per match</div>
                  </>
                ) : <span className="text-muted-foreground">—</span>}
              </td>
              <td className="py-2 pr-2">
                {r.gameShare === null ? <span className="text-muted-foreground">—</span> : (
                  <><span className="num">{percent(r.gameShare)}</span><span className="text-small text-muted-foreground"> of games</span></>
                )}
              </td>
              <td className="py-2 pr-2">
                {r.winRate === null ? <span className="text-muted-foreground">—</span> : (
                  <>
                    <span className="num">{percent(r.winRate)}</span>
                    <div className="text-small text-muted-foreground">{r.wins} W / {r.losses} L / {r.ties} T</div>
                  </>
                )}
              </td>
              <td className="num py-2 text-right">{r.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {children}
      {lens.leftOut > 0 && (
        <p className="mt-2 text-small text-muted-foreground" data-testid="left-out">
          {matchesText(lens.leftOut)} left out{why ? `: ${why}` : ''}.
        </p>
      )}
    </div>
  )
}

// "Weaker partner on the left: −0.21 over 34 matches; −0.006 per match vs +0.002 otherwise."
function WeakerLeftLine({ c }) {
  return (
    <p className={cn('mt-3 border-t border-line pt-3', c.few && 'few')} data-testid="weaker-left">
      <span className="font-semibold">Weaker partner on the left: </span>
      {!c.n ? (
        <span className="text-muted-foreground">no matches yet.</span>
      ) : c.levelAvg === null ? (
        <span className="text-muted-foreground">{matchesText(c.n)}, none with a level change.</span>
      ) : (
        <>
          <span className={cn('num', tone(c.levelTotal))}>{signed(c.levelTotal)}</span> over {matchesText(c.n)};{' '}
          <span className={cn('num', tone(c.levelAvg))}>{signed3(c.levelAvg)}</span> per match vs{' '}
          {c.othersAvg === null ? '— ' : <span className={cn('num', tone(c.othersAvg))}>{signed3(c.othersAvg)}</span>} otherwise.
        </>
      )}
    </p>
  )
}
