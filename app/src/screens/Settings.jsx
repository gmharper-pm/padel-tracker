// Settings (spec, Screens: Settings, in the menu): rule numbers, players (rename, merge), clubs,
// and the backup file: save one, restore from one.
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Choice, inputClass } from '@/components/Choice'
import { RULES, setRule, renameClub, setClubIndoor, deleteClub, clubCounts } from '@/lib/settings'
import { addClub, scoreText } from '@/lib/draft'
import { renamePlayer, mergePlayers, playerCounts } from '@/lib/players'
import { parse, emptyState } from '@/lib/storage'
import { countsText, formatDate } from '@/lib/display'

function Card({ title, children, className, ...props }) {
  return (
    <section className={cn('rounded-card bg-surface p-4', className)} {...props}>
      <h3 className="mb-4 font-heading text-section font-bold uppercase tracking-wide">{title}</h3>
      {children}
    </section>
  )
}

export default function Settings({ state, setState, onBackup, showBackup }) {
  const backupRef = useRef(null)
  useEffect(() => {
    if (showBackup) backupRef.current?.scrollIntoView({ block: 'start' })
  }, [showBackup])

  return (
    <div className="grid gap-[14px]">
      <h2 className="font-heading text-section font-bold uppercase tracking-wide">Settings</h2>
      <div className="grid grid-cols-2 items-start gap-[14px]">
        <div className="grid gap-[14px]">
          <Rules state={state} setState={setState} />
          <Clubs state={state} setState={setState} />
        </div>
        <div className="grid gap-[14px]">
          <Backup state={state} setState={setState} onBackup={onBackup} innerRef={backupRef} />
          <Players state={state} setState={setState} />
        </div>
      </div>
    </div>
  )
}

function Rules({ state, setState }) {
  return (
    <Card title="Rule numbers">
      <p className="-mt-2 mb-4 text-small text-muted-foreground">Change one and every match is worked out again. Nothing needs re-saving.</p>
      <div className="grid gap-3">
        {RULES.map((r) => <RuleRow key={r.key} rule={r} state={state} setState={setState} />)}
      </div>
    </Card>
  )
}

function RuleRow({ rule, state, setState }) {
  const value = String(state.settings[rule.key])
  const [text, setText] = useState(value)
  const [error, setError] = useState('')
  useEffect(() => setText(value), [value]) // a restore changes it from outside

  const commit = () => {
    if (text.trim() === value) return setError('')
    const res = setRule(state, rule.key, text)
    if (!res.ok) return setError(res.error)
    setError('')
    setState(res.state)
  }
  return (
    <div className="grid grid-cols-[120px_100px_1fr] items-center gap-3">
      <label htmlFor={`rule-${rule.key}`}>{rule.label}</label>
      <div className="relative">
        <input
          id={`rule-${rule.key}`}
          inputMode="decimal"
          className={cn(inputClass, 'num w-full', rule.unit && 'pr-7', error && 'border-loss')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
        {rule.unit && <span className="pointer-events-none absolute top-2 right-3 text-muted-foreground">{rule.unit}</span>}
      </div>
      <span className={cn('text-small', error ? 'text-loss' : 'text-muted-foreground')}>{error || rule.help}</span>
    </div>
  )
}

function Clubs({ state, setState }) {
  const counts = useMemo(() => clubCounts(state.matches), [state.matches])
  const [name, setName] = useState('')
  const [indoor, setIndoor] = useState(null)
  const [error, setError] = useState('')
  const clubs = [...state.clubs].sort((a, b) => a.name.localeCompare(b.name))

  const add = () => {
    const res = addClub(state, name, indoor)
    if (!res.ok) return setError(res.error)
    setState(res.state)
    setName('')
    setIndoor(null)
    setError('')
  }

  return (
    <Card title="Clubs">
      {!clubs.length && <p className="mb-3 text-small text-muted-foreground">No clubs yet.</p>}
      <ul className="mb-4 grid gap-1">
        {clubs.map((c) => <ClubRow key={c.id} club={c} n={counts.get(c.id) || 0} state={state} setState={setState} />)}
      </ul>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <input aria-label="New club name" placeholder="New club" className={cn(inputClass, 'w-48')} value={name} onChange={(e) => setName(e.target.value)} />
        <Choice
          label="New club indoor or outdoor"
          options={[{ value: true, label: 'Indoor' }, { value: false, label: 'Outdoor' }]}
          value={indoor}
          onChange={setIndoor}
        />
        <Button type="button" variant="secondary" className="bg-line" onClick={add}>Add club</Button>
      </div>
      {error && <p className="mt-2 text-small text-loss">{error}</p>}
    </Card>
  )
}

function ClubRow({ club, n, state, setState }) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(club.name)
  const [error, setError] = useState('')
  const apply = (res, after) => {
    if (!res.ok) return setError(res.error)
    setError('')
    setState(res.state)
    after?.()
  }
  return (
    <li className="grid grid-cols-[1fr_auto_auto] items-center gap-3 py-1" data-testid="club-row">
      {editing ? (
        <input
          aria-label={`New name for ${club.name}`}
          autoFocus
          className={cn(inputClass, 'h-8')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply(renameClub(state, club.id, text), () => setEditing(false))
            if (e.key === 'Escape') setEditing(false)
          }}
        />
      ) : (
        <span>
          {club.name} <span className="ml-1 text-small text-muted-foreground">{n} match{n === 1 ? '' : 'es'}</span>
          {error && <span className="ml-2 text-small text-loss">{error}</span>}
        </span>
      )}
      <Choice
        label={`${club.name} indoor or outdoor`}
        options={[{ value: true, label: 'Indoor' }, { value: false, label: 'Outdoor' }]}
        value={club.indoor}
        required
        onChange={(v) => apply(setClubIndoor(state, club.id, v))}
      />
      <div className="flex gap-1">
        {editing ? (
          <Button size="sm" variant="ghost" onClick={() => apply(renameClub(state, club.id, text), () => setEditing(false))}>Save</Button>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => { setText(club.name); setEditing(true) }}>Rename</Button>
        )}
        {!editing && n === 0 && (
          <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => apply(deleteClub(state, club.id))}>Remove</Button>
        )}
      </div>
    </li>
  )
}

function Players({ state, setState }) {
  const [filter, setFilter] = useState('')
  const counts = useMemo(() => playerCounts(state.matches), [state.matches])
  const q = filter.trim().toLowerCase()
  const list = state.players
    .filter((p) => !q || p.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <Card title="Players">
      <p className="-mt-2 mb-3 text-small text-muted-foreground">Rename or merge; every match updates. {state.players.length} players.</p>
      <input aria-label="Find a player" placeholder="Find a player" className={cn(inputClass, 'mb-3 w-full')} value={filter} onChange={(e) => setFilter(e.target.value)} />
      {!list.length ? (
        <p className="text-small text-muted-foreground">{state.players.length ? 'No one by that name.' : 'Players appear here once you’ve named them in a match.'}</p>
      ) : (
        <ul className="grid max-h-[420px] gap-1 overflow-y-auto pr-1">
          {list.map((p) => <PlayerRow key={p.id} player={p} counts={counts.get(p.id) || {}} state={state} setState={setState} />)}
        </ul>
      )}
    </Card>
  )
}

function PlayerRow({ player, counts, state, setState }) {
  const [mode, setMode] = useState(null) // null | 'rename' | 'merge'
  const [text, setText] = useState(player.name)
  const [into, setInto] = useState('')
  const [error, setError] = useState('')
  const [clashes, setClashes] = useState([])
  const close = () => { setMode(null); setError(''); setClashes([]) }

  const rename = () => {
    const res = renamePlayer(state.players, player.id, text)
    if (!res.ok) return setError(res.error)
    setState({ ...state, players: res.players })
    close()
  }
  const merge = () => {
    if (!into) return setError('Pick who to merge into.')
    const res = mergePlayers(state, player.id, into)
    if (!res.ok) {
      setError(res.error)
      return setClashes(res.clashes)
    }
    setState(res.state)
  }
  const others = state.players.filter((p) => p.id !== player.id).sort((a, b) => a.name.localeCompare(b.name))

  return (
    <li className="rounded-lg px-2 py-1.5 hover:bg-line/30" data-testid="player-row">
      <div className="flex items-center gap-3">
        <span className="flex-1">
          {player.name} <span className="ml-1 text-small text-muted-foreground">{countsText(counts)}</span>
        </span>
        {!mode && (
          <>
            <Button size="sm" variant="ghost" onClick={() => { setText(player.name); setMode('rename') }}>Rename</Button>
            <Button size="sm" variant="ghost" onClick={() => { setInto(''); setMode('merge') }}>Merge</Button>
          </>
        )}
      </div>
      {mode === 'rename' && (
        <div className="mt-2 flex items-center gap-2">
          <input
            aria-label={`New name for ${player.name}`}
            autoFocus
            className={cn(inputClass, 'h-8 flex-1')}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') rename(); if (e.key === 'Escape') close() }}
          />
          <Button size="sm" variant="secondary" className="bg-line" onClick={rename}>Save</Button>
          <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
        </div>
      )}
      {mode === 'merge' && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-small text-muted-foreground">Same person as</span>
          <select aria-label={`Merge ${player.name} into`} className={cn(inputClass, 'h-8 flex-1')} value={into} onChange={(e) => { setInto(e.target.value); setError(''); setClashes([]) }}>
            <option value="">Pick a player</option>
            {others.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <Button size="sm" variant="secondary" className="bg-line" onClick={merge}>Merge</Button>
          <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
        </div>
      )}
      {mode === 'merge' && !error && into && (
        <p className="mt-1 text-small text-muted-foreground">
          “{player.name}” goes, and their matches move to “{others.find((p) => p.id === into)?.name}”.
        </p>
      )}
      {error && (
        <div className="mt-1 text-small text-loss" role="alert">
          {error}
          {clashes.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {clashes.map((m) => <li key={m.id}>{formatDate(m.date)}, {scoreText(m.sets)}</li>)}
            </ul>
          )}
        </div>
      )}
    </li>
  )
}

function Backup({ state, setState, onBackup, innerRef }) {
  const fileRef = useRef(null)
  const [pending, setPending] = useState(null) // a checked file waiting for "replace?"
  const [error, setError] = useState(null)
  const [done, setDone] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const last = state.settings.lastBackupAt

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // picking the same file again still works
    if (!file) return
    setDone('')
    const res = parse(await file.text())
    if (!res.ok) return setError(res)
    setError(null)
    setPending({ ...res, fileName: file.name })
  }

  const restore = () => {
    setState(pending.state)
    const s = pending.summary
    setDone(`Restored ${s.matches} matches from ${pending.fileName}.`)
    setPending(null)
  }

  return (
    <Card title="Backup" ref={innerRef} id="backup">
      <p className="-mt-2 mb-4 text-small text-muted-foreground">
        Your data lives only in this browser. A backup file is the copy you keep on your laptop.{' '}
        {last ? `Last backup: ${formatDate(last.slice(0, 10))}.` : 'No backup saved yet.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" className="bg-line" onClick={() => { setDone(''); onBackup() }}>Save a backup</Button>
        <Button type="button" variant="secondary" className="bg-line" onClick={() => fileRef.current?.click()}>Restore from backup…</Button>
        <input ref={fileRef} type="file" accept=".json,application/json" aria-label="Backup file" className="hidden" onChange={pick} />
        <Button type="button" variant="ghost" className="ml-auto text-muted-foreground" onClick={() => setConfirmDelete(true)} disabled={!state.matches.length && !state.players.length && !state.clubs.length}>
          Delete all data
        </Button>
      </div>
      {done && <p role="status" className="mt-3 text-small">{done}</p>}
      {error && (
        <div role="alert" className="mt-3 text-small text-loss">
          {error.error} Nothing was changed.
          {error.problems?.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {error.problems.slice(0, 5).map((p) => <li key={p}>{p}</li>)}
              {error.problems.length > 5 && <li>and {error.problems.length - 5} more</li>}
            </ul>
          )}
        </div>
      )}

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace everything with this backup?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending && (
                <>
                  {pending.fileName}: {pending.summary.matches} matches
                  {pending.summary.from && `, ${formatDate(pending.summary.from)} to ${formatDate(pending.summary.to)}`},{' '}
                  {pending.summary.players} players, {pending.summary.clubs} clubs.
                  <br />
                  What’s in the app now ({state.matches.length} matches) will be replaced.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={restore}>Replace</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all data?</AlertDialogTitle>
            <AlertDialogDescription>
              All {state.matches.length} matches, {state.players.length} players and {state.clubs.length} clubs are removed from this browser.
              Only a backup file can bring them back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my data</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setState(emptyState())
                setConfirmDelete(false)
                setDone('All data deleted.')
              }}
            >
              Delete all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
