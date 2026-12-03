// The match form, used by Log match (new) and Matches (edit). Result, game share and both strengths
// are worked out live from what's typed (spec, Architecture: "Working out a match").
import { useState } from 'react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import { Choice, Field, Pill, inputClass } from './Choice'
import PlayerField from './PlayerField'
import { SHOT_GROUPS } from '@/data/shots'
import { draftToMatch, addClub, scoreText } from '@/lib/draft'
import { result, gameShare, opponentStrength, partnerStrength, r2 } from '@/lib/match'
import { capital, percent, signed } from '@/lib/display'

const GAMES = [0, 1, 2, 3, 4, 5, 6, 7]
const PEOPLE = [
  { key: 'me', label: 'Me' },
  { key: 'partner', label: 'Partner' },
  { key: 'opp1', label: 'Opponent 1' },
  { key: 'opp2', label: 'Opponent 2' },
]

function Card({ title, children, className }) {
  return (
    <section className={cn('rounded-card bg-surface p-4', className)}>
      {title && <h3 className="mb-4 font-heading text-section font-bold uppercase tracking-wide">{title}</h3>}
      {children}
    </section>
  )
}

export default function MatchForm({ draft, setDraft, state, setState, onSave, saveLabel = 'Save match', extraButtons }) {
  const [tried, setTried] = useState(false)
  const { match, names, problems } = draftToMatch(draft)
  const set = (patch) => setDraft({ ...draft, ...patch })
  const setPerson = (key, patch) => set({ [key]: { ...draft[key], ...patch } })

  const save = () => {
    setTried(true)
    if (!problems.length) onSave(match, names)
  }

  return (
    <form
      className="grid grid-cols-[1fr_300px] items-start gap-[14px]"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div className="grid gap-[14px]">
        <Card title="The match">
          <div className="grid grid-cols-[180px_1fr] gap-x-6 gap-y-5">
            <Field label="Date">
              <input type="date" aria-label="Date" className={cn(inputClass, 'num')} value={draft.date} onChange={(e) => set({ date: e.target.value })} />
            </Field>
            <ClubPicker draft={draft} set={set} state={state} setState={setState} />
            <Field label="My side">
              <Choice
                label="My side"
                options={[{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }]}
                value={draft.side}
                onChange={(side) => set({ side })}
              />
            </Field>
            <p className="self-end pb-1 text-small text-muted-foreground">
              {draft.side ? `My partner played ${draft.side === 'left' ? 'right' : 'left'}.` : ''}
            </p>
          </div>
          <SetScores sets={draft.sets} onChange={(sets) => set({ sets })} />
        </Card>

        <Card title="Players">
          <p className="mb-3 text-small text-muted-foreground">Levels before the match. Mine is filled in from my current level.</p>
          <div className="grid grid-cols-[110px_1fr_110px_110px] items-start gap-x-3 gap-y-2">
            <span />
            <span className="label">Name</span>
            <span className="label">Level</span>
            <span className="label">Reliability</span>
            {PEOPLE.map(({ key, label }) => (
              <div key={key} className="contents">
                <span className="pt-2">{label}</span>
                {key === 'me' ? (
                  <span />
                ) : (
                  <PlayerField
                    label={label}
                    value={draft[key].name}
                    onChange={(name) => setPerson(key, { name })}
                    players={state.players}
                    matches={state.matches}
                  />
                )}
                <input
                  aria-label={`${label} level`}
                  inputMode="decimal"
                  placeholder="–"
                  className={cn(inputClass, 'num w-full')}
                  value={draft[key].level}
                  onChange={(e) => setPerson(key, { level: e.target.value })}
                />
                <div className="relative">
                  <input
                    aria-label={`${label} reliability`}
                    inputMode="numeric"
                    placeholder="–"
                    className={cn(inputClass, 'num w-full pr-7')}
                    value={draft[key].reliability}
                    onChange={(e) => setPerson(key, { reliability: e.target.value })}
                  />
                  <span className="pointer-events-none absolute top-2 right-3 text-muted-foreground">%</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="After the match">
          <p className="-mt-2 mb-4 text-small text-muted-foreground">All optional.</p>
          <Field label="My level after" className="mb-5 w-[180px]">
            <input
              aria-label="My level after"
              inputMode="decimal"
              placeholder="Once Playtomic updates"
              className={cn(inputClass, 'num')}
              value={draft.levelAfter}
              onChange={(e) => set({ levelAfter: e.target.value })}
            />
          </Field>
          <ShotTicks label="Strengths" value={draft.strengths} onChange={(strengths) => set({ strengths })} />
          <ShotTicks label="To improve" value={draft.toImprove} onChange={(toImprove) => set({ toImprove })} />
          <div className="mb-5 grid grid-cols-[1fr_auto] items-end gap-6">
            <Field label="Focus">
              <select
                aria-label="Focus"
                className={cn(inputClass, 'w-full')}
                value={draft.focus.shot}
                onChange={(e) => set({ focus: { ...draft.focus, shot: e.target.value } })}
              >
                <option value="">None</option>
                {SHOT_GROUPS.map((g) => (
                  <optgroup key={g.group} label={g.group}>
                    {g.shots.map((s) => (
                      <option key={s} value={s}>{capital(s)}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </Field>
            <Field label="How well, 1–5">
              <Choice
                label="Focus rating"
                options={[1, 2, 3, 4, 5]}
                value={draft.focus.rating}
                onChange={(rating) => set({ focus: { ...draft.focus, rating } })}
                pillClassName="num w-9 px-0"
              />
            </Field>
          </div>
          <Field label="Notes">
            <textarea
              aria-label="Notes"
              rows={3}
              className={cn(inputClass, 'h-auto py-2')}
              value={draft.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </Field>
        </Card>
      </div>

      <aside className="sticky top-4 grid gap-[14px]">
        <Live match={match} settings={state.settings} />
        {tried && problems.length > 0 && (
          <ul className="grid gap-1 text-small text-loss" role="alert">
            {problems.map((p) => <li key={p}>{p}</li>)}
          </ul>
        )}
        <Button type="submit" size="lg" className="h-11 text-[15px] font-semibold">{saveLabel}</Button>
        {extraButtons}
        <p className="text-small text-muted-foreground">Needs a date, my side and at least one set. Everything else can be blank.</p>
      </aside>
    </form>
  )
}

// Live: result and strengths as they'd be saved.
function Live({ match, settings }) {
  const hasSets = match.sets.length > 0
  const res = hasSets ? result(match) : null
  const share = hasSets ? gameShare(match) : null
  const opp = opponentStrength(match, settings)
  const partner = partnerStrength(match, settings)
  const { me, partner: p, opp1, opp2 } = match
  const oppGap = opp !== 'unsure' ? r2((opp1.level + opp2.level) / 2 - (me.level + p.level) / 2) : null
  const partnerGap = partner !== 'unsure' ? r2(p.level - me.level) : null

  return (
    <section className="rounded-card bg-surface p-4" aria-label="Live result">
      <span className="label">Result</span>
      <div
        data-testid="live-result"
        className={cn('num text-[52px] leading-none', res === 'win' && 'text-lime', res === 'loss' && 'text-loss', !res && 'text-muted-foreground')}
      >
        {res ? capital(res) : '—'}
      </div>
      <div className="num mt-1 text-section text-muted-foreground">{hasSets ? scoreText(match.sets) : 'No sets yet'}</div>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="label self-center">Game share</dt>
        <dd data-testid="live-share" className="num text-stat leading-none">{share === null ? '—' : percent(share)}</dd>
        <dt className="label self-center">Opponents</dt>
        <dd data-testid="live-opponents">
          <span className="num text-stat leading-none">{capital(opp)}</span>
          {oppGap !== null && <span className="ml-2 text-small text-muted-foreground">gap {signed(oppGap)}</span>}
        </dd>
        <dt className="label self-center">Partner</dt>
        <dd data-testid="live-partner">
          <span className="num text-stat leading-none">{capital(partner)}</span>
          {partnerGap !== null && <span className="ml-2 text-small text-muted-foreground">{signed(partnerGap)}</span>}
        </dd>
      </dl>
    </section>
  )
}

// Sets: tap my games, then theirs. Set 3 only if it was played. Tap a picked number again to clear it.
function SetScores({ sets, onChange }) {
  const put = (i, side, v) => onChange(sets.map((s, j) => (j === i ? (side === 0 ? [v, s[1]] : [s[0], v]) : s)))
  return (
    <div className="mt-5 grid gap-3">
      <div className="grid grid-cols-[60px_1fr_1fr] gap-x-6">
        <span className="label">Sets</span>
        <span className="label">My games</span>
        <span className="label">Their games</span>
      </div>
      {sets.map((s, i) => (
        <div key={i} className="grid grid-cols-[60px_1fr_1fr] items-center gap-x-6">
          <span className="text-small">Set {i + 1}{i === 2 && <span className="block text-muted-foreground">if played</span>}</span>
          {[0, 1].map((side) => (
            <Choice
              key={side}
              label={`Set ${i + 1} ${side === 0 ? 'my' : 'their'} games`}
              options={GAMES}
              value={s[side]}
              onChange={(v) => put(i, side, v)}
              pillClassName="num w-8 px-0"
              className="gap-1"
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function ShotTicks({ label, value, onChange }) {
  const toggle = (shot) => onChange(value.includes(shot) ? value.filter((s) => s !== shot) : [...value, shot])
  return (
    <div className="mb-5" role="group" aria-label={label}>
      <span className="label">{label}</span>
      <div className="mt-2 grid gap-2">
        {SHOT_GROUPS.map((g) => (
          <div key={g.group} className="grid grid-cols-[120px_1fr] items-start gap-3">
            <span className="pt-1 text-small text-muted-foreground">{g.group}</span>
            <div className="flex flex-wrap gap-1.5">
              {g.shots.map((shot) => (
                <Pill key={shot} on={value.includes(shot)} onClick={() => toggle(shot)}>{capital(shot)}</Pill>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Club from the list; indoor or outdoor is set once per club. "+ New club" adds one right here.
function ClubPicker({ draft, set, state, setState }) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [indoor, setIndoor] = useState(null)
  const [error, setError] = useState('')
  const club = state.clubs.find((c) => c.id === draft.clubId)

  const add = () => {
    const res = addClub(state, name, indoor)
    if (!res.ok) return setError(res.error)
    setState(res.state)
    set({ clubId: res.club.id })
    setAdding(false)
    setName('')
    setIndoor(null)
    setError('')
  }

  return (
    <Field label="Club">
      {!adding ? (
        <div className="flex items-center gap-3">
          <select
            aria-label="Club"
            className={cn(inputClass, 'min-w-60')}
            value={draft.clubId || ''}
            onChange={(e) => (e.target.value === '+new' ? setAdding(true) : set({ clubId: e.target.value || null }))}
          >
            <option value="">No club</option>
            {[...state.clubs].sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
            <option value="+new">+ New club</option>
          </select>
          {club && <span className="text-small text-muted-foreground">{club.indoor ? 'Indoor' : 'Outdoor'}</span>}
        </div>
      ) : (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <input
              aria-label="New club name"
              placeholder="Club name"
              autoFocus
              className={cn(inputClass, 'min-w-60')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  add()
                }
              }}
            />
            <Choice
              label="Indoor or outdoor"
              options={[{ value: true, label: 'Indoor' }, { value: false, label: 'Outdoor' }]}
              value={indoor}
              onChange={setIndoor}
            />
            <Button type="button" variant="secondary" className="bg-line" onClick={add}>Add club</Button>
            <Button type="button" variant="ghost" onClick={() => { setAdding(false); setError('') }}>Cancel</Button>
          </div>
          {error && <p className="text-small text-loss">{error}</p>}
        </div>
      )}
    </Field>
  )
}
