// Dashboard (spec, Screens: Dashboard). Part 1: time filter, overview, my level over time.
// The time filter filters the whole page; level change is always worked out over all matches.
import { useMemo } from 'react'
import { cn } from 'cn'
import { Area, AreaChart, CartesianGrid, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartContainer } from '@/components/ui/chart'
import Lenses from '@/components/Lenses'
import ShotsFocus from '@/components/ShotsFocus'
import { TIME_RANGES, filterByTime, overview, todayKey, matchesSinceBackup, NUDGE_AT } from '@/lib/lenses'
import { levelChanges, currentLevel, chartMarks } from '@/lib/level'
import { levelChart, levelDomain, levelTicks } from '@/lib/dashboard'
import { scoreText } from '@/lib/draft'
import { formatDate, level, percent, signed, capital } from '@/lib/display'

const LIME = '#d7ff1e'
const shortDate = (key) => formatDate(key).split(' ').slice(0, 2).join(' ') // "15 Nov"

export default function Dashboard({ state, range, setRange, onLogMatch, onBackup }) {
  const changes = useMemo(() => levelChanges(state.matches), [state.matches])
  const matches = useMemo(() => filterByTime(state.matches, range, todayKey()), [state.matches, range])
  const current = useMemo(() => currentLevel(state.matches), [state.matches])

  if (!state.matches.length) {
    return (
      <section className="rounded-card bg-surface p-4">
        <h2 className="font-heading text-section font-bold uppercase tracking-wide">Dashboard</h2>
        <p className="mt-2 text-muted-foreground">
          No matches yet.{' '}
          <button type="button" className="underline hover:text-foreground" onClick={onLogMatch}>Log one</button>, or restore a backup from the menu.
        </p>
      </section>
    )
  }

  const rangeLabel = TIME_RANGES.find((r) => r.id === range)?.label.toLowerCase()

  return (
    <div className="grid gap-[14px]">
      <div className="flex items-center justify-between gap-4">
        <TimePills range={range} setRange={setRange} />
        <BackupNudge state={state} onBackup={onBackup} />
      </div>
      <Overview matches={matches} changes={changes} current={current} rangeLabel={rangeLabel} />
      <LevelChart matches={matches} changes={changes} rangeLabel={rangeLabel} />
      <Lenses matches={matches} changes={changes} settings={state.settings} />
      <ShotsFocus matches={matches} />
    </div>
  )
}

// After 10 new matches since the last backup, a gentle line; saving a backup clears it.
function BackupNudge({ state, onBackup }) {
  const n = matchesSinceBackup(state.matches, state.settings.lastBackupAt)
  if (n < NUDGE_AT) return null
  return (
    <p className="text-small text-muted-foreground" data-testid="backup-nudge">
      {n} matches since your last backup.{' '}
      <button type="button" className="text-foreground underline underline-offset-2" onClick={onBackup}>Save a backup</button>
    </p>
  )
}

function TimePills({ range, setRange }) {
  return (
    <div role="group" aria-label="Time filter" className="flex gap-2">
      {TIME_RANGES.map((r) => (
        <button
          key={r.id}
          type="button"
          aria-pressed={range === r.id}
          onClick={() => setRange(r.id)}
          className={cn(
            'rounded-full border px-4 py-1.5 text-[13px] transition-colors',
            range === r.id ? 'border-lime bg-lime font-semibold text-background' : 'border-line text-muted-foreground hover:text-foreground',
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}

const Change = ({ value, className }) =>
  value === null || value === undefined ? <span className={cn('text-muted-foreground', className)}>—</span> : (
    <span className={cn(value > 0 && 'text-lime', value < 0 && 'text-loss', className)}>
      {value > 0 ? '▲ ' : value < 0 ? '▼ ' : ''}{signed(value)}
    </span>
  )

function Stat({ label, children, sub, testId }) {
  return (
    <div className="grid content-start gap-1 border-l border-line pl-5">
      <span className="label">{label}</span>
      <span className="num text-[26px] leading-none" data-testid={testId}>{children}</span>
      {sub && <span className="text-small text-muted-foreground">{sub}</span>}
    </div>
  )
}

function Overview({ matches, changes, current, rangeLabel }) {
  const o = useMemo(() => overview(matches, changes), [matches, changes])
  const plural = (n) => `${n} match${n === 1 ? '' : 'es'}`
  return (
    <section className="rounded-card bg-surface p-4" aria-label="Overview">
      <div className="grid grid-cols-[1.2fr_1fr_1fr_1fr] gap-5">
        <div className="grid content-start gap-1">
          <span className="label">Current level</span>
          <span className="num text-[52px] leading-none" data-testid="current-level">{current ? level(current.level) : '—'}</span>
          {current && (
            <span className="text-small text-muted-foreground">
              {current.reliability !== null ? `${current.reliability}% reliable · ` : ''}
              {current.isAfter ? 'after' : 'before'} {formatDate(current.date)}
            </span>
          )}
        </div>
        <Stat label="Win rate" testId="win-rate" sub={`${o.wins} W / ${o.losses} L / ${o.ties} T · ${plural(o.n)}`}>
          {o.winRate === null ? '—' : percent(o.winRate)}
        </Stat>
        <Stat label="Game share" testId="game-share" sub={`of games · ${plural(o.n)}`}>
          {o.gameShare === null ? '—' : percent(o.gameShare)}
        </Stat>
        <Stat label="Level change" testId="level-change" sub={o.levelN ? `${rangeLabel} · ${plural(o.levelN)}` : 'no levels to compare'}>
          <Change value={o.levelN ? o.levelTotal : null} />
        </Stat>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <span className="label">Last 5 matches</span>
        {!o.last5.length ? (
          <p className="mt-2 text-small text-muted-foreground">No matches in the {rangeLabel}.</p>
        ) : (
          <ol className="mt-2 grid grid-cols-5 gap-3" data-testid="last-5">
            {o.last5.map(({ match, result, change }) => (
              <li key={match.id} className="flex items-center gap-3 rounded-lg bg-background/40 px-3 py-2">
                <span
                  title={capital(result)}
                  className={cn(
                    'num inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[13px]',
                    result === 'win' && 'bg-lime text-background',
                    result === 'loss' && 'bg-loss text-background',
                    result === 'tie' && 'bg-line text-foreground',
                  )}
                >
                  {result[0].toUpperCase()}
                </span>
                <span className="grid min-w-0">
                  <span className="num truncate">{scoreText(match.sets)}</span>
                  <span className="text-small text-muted-foreground">
                    {shortDate(match.date)} · <Change value={change} />
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

function LevelChart({ matches, changes, rangeLabel }) {
  const points = useMemo(() => levelChart(matches, changes), [matches, changes])
  const marks = chartMarks(points)
  const domain = levelDomain(points)

  return (
    <section className="rounded-card bg-surface p-4" aria-label="My level over time">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="font-heading text-section font-bold uppercase tracking-wide">My level over time</h2>
        {marks && (
          <div className="flex gap-5 text-small text-muted-foreground" data-testid="chart-marks">
            <span>Start <b className="num text-foreground">{level(marks.start.level)}</b></span>
            <span>Low <b className="num text-foreground">{level(marks.lowest.level)}</b></span>
            <span>High <b className="num text-foreground">{level(marks.highest.level)}</b></span>
            <span>Now <b className="num text-lime">{level(marks.current.level)}</b></span>
          </div>
        )}
      </div>
      {points.length < 2 ? (
        <p className="py-10 text-center text-muted-foreground">
          {points.length ? 'One level so far: the line starts with the next match.' : `No levels in the ${rangeLabel}.`}
        </p>
      ) : (
        <ChartContainer config={{ level: { label: 'Level', color: LIME } }} className="aspect-auto h-[320px] w-full">
          <AreaChart data={points} margin={{ top: 16, right: 48, bottom: 0, left: 20 }}>
            <defs>
              <linearGradient id="levelFade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={LIME} stopOpacity={0.28} />
                <stop offset="100%" stopColor={LIME} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#24323e" strokeDasharray="3 4" />
            <XAxis
              dataKey="i"
              type="number"
              domain={[0, points.length - 1]}
              ticks={dateTicks(points)}
              tickFormatter={(i) => shortDate(points[i]?.date)}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              domain={domain}
              tickFormatter={(v) => v.toFixed(2)}
              tickLine={false}
              axisLine={false}
              width={44}
              orientation="right"
              ticks={levelTicks(domain)}
            />
            <Tooltip content={<PointTip />} cursor={{ stroke: '#8a8a8a', strokeDasharray: '3 3' }} />
            <Area
              type="linear"
              dataKey="level"
              stroke={LIME}
              strokeWidth={2}
              fill="url(#levelFade)"
              dot={points.length <= 60 ? { r: 2.5, fill: LIME, stroke: 'none' } : false}
              activeDot={{ r: 5, fill: LIME, stroke: '#0b1620', strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <ReferenceDot x={marks.current.i} y={marks.current.level} r={7} fill={LIME} stroke="#0b1620" strokeWidth={3} />
          </AreaChart>
        </ChartContainer>
      )}
    </section>
  )
}

// About 8 evenly spaced date labels, always including the first and last point.
function dateTicks(points) {
  const n = points.length
  const step = Math.max(1, Math.ceil(n / 8))
  const ticks = []
  for (let i = 0; i < n; i += step) ticks.push(i)
  if (ticks.at(-1) !== n - 1) {
    if (n - 1 - ticks.at(-1) < step / 2) ticks.pop()
    ticks.push(n - 1)
  }
  return ticks
}

function PointTip({ active, payload }) {
  const p = active && payload?.[0]?.payload
  if (!p) return null
  return (
    <div className="grid min-w-48 gap-1 rounded-lg bg-line px-3 py-2 text-small shadow-lg" data-testid="chart-tip">
      <span className="num text-[15px]">{formatDate(p.date)}</span>
      {p.kind === 'after' ? (
        <span>Level after: <b className="num">{level(p.level)}</b></span>
      ) : (
        <>
          <span>
            <span className={cn('font-semibold', p.result === 'win' && 'text-lime', p.result === 'loss' && 'text-loss')}>{capital(p.result)}</span>{' '}
            <span className="num">{p.score}</span>
          </span>
          <span className="text-muted-foreground">My level before <b className="num text-foreground">{level(p.level)}</b></span>
          <span className="text-muted-foreground">
            My pair <b className="num text-foreground">{p.pairAvg === null ? '—' : level(p.pairAvg)}</b> vs opponents{' '}
            <b className="num text-foreground">{p.oppAvg === null ? '—' : level(p.oppAvg)}</b>
          </span>
          <span className="text-muted-foreground">Level change <Change value={p.change} className="num" /></span>
        </>
      )}
    </div>
  )
}
