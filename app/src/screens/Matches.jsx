// Matches (spec, Screens): every match with names next to the score. Open one to change any field
// or delete it; fill in "my level after" right in the list a day later.
import { useMemo, useState } from 'react'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import MatchForm from '@/components/MatchForm'
import { inputClass } from '@/components/Choice'
import { draftFromMatch, saveMatch, deleteMatch, setLevelAfter, scoreText } from '@/lib/draft'
import { result, gameShare } from '@/lib/match'
import { sortMatches, levelChanges } from '@/lib/level'
import { formatDate, level, percent, signed, capital } from '@/lib/display'

export default function Matches({ state, setState }) {
  const [editing, setEditing] = useState(null) // { draft } while a match is open

  if (editing) {
    const close = () => setEditing(null)
    return (
      <div className="grid gap-[14px]">
        <div className="flex items-baseline gap-4">
          <button type="button" className="text-small text-muted-foreground hover:text-foreground" onClick={close}>← Matches</button>
          <h2 className="font-heading text-section font-bold uppercase tracking-wide">Edit match, {formatDate(editing.original.date)}</h2>
        </div>
        <MatchForm
          draft={editing.draft}
          setDraft={(draft) => setEditing({ ...editing, draft })}
          state={state}
          setState={setState}
          saveLabel="Save changes"
          onSave={(match, names) => {
            setState(saveMatch(state, match, names).state)
            close()
          }}
          extraButtons={
            <>
              <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
              <DeleteButton
                match={editing.original}
                onDelete={() => {
                  setState(deleteMatch(state, editing.original.id))
                  close()
                }}
              />
            </>
          }
        />
      </div>
    )
  }

  return (
    <MatchList
      state={state}
      setState={setState}
      onOpen={(m) => setEditing({ original: m, draft: draftFromMatch(m, state.players) })}
    />
  )
}

function DeleteButton({ match, onDelete }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button type="button" variant="ghost" className="text-loss hover:text-loss" />}>
        Delete match
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this match?</AlertDialogTitle>
          <AlertDialogDescription>
            {formatDate(match.date)}, {scoreText(match.sets)}. This can’t be undone, unless you restore a backup.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onDelete}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function MatchList({ state, setState, onOpen }) {
  const { matches, players, clubs } = state
  const rows = useMemo(() => sortMatches(matches).reverse(), [matches])
  const changes = useMemo(() => levelChanges(matches), [matches])
  const name = (p) => players.find((x) => x.id === p?.playerId)?.name || '—'
  const clubName = (id) => clubs.find((c) => c.id === id)?.name || ''

  return (
    <div className="grid gap-[14px]">
      <div className="flex items-baseline gap-3">
        <h2 className="font-heading text-section font-bold uppercase tracking-wide">Matches</h2>
        <span className="num text-muted-foreground">{matches.length}</span>
      </div>
      {!rows.length ? (
        <p className="rounded-card bg-surface p-4 text-muted-foreground">No matches yet. Log one, or restore a backup in Settings.</p>
      ) : (
        <div className="rounded-card bg-surface px-4 py-2">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line">
                {['Date', 'Club', 'Side', 'Score', '', 'Games', 'Partner', 'Opponents', 'Level', 'After', 'Change'].map((h, i) => (
                  <th key={i} className="label py-2 pr-3 font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const res = result(m)
                const change = changes.get(m.id)
                return (
                  <tr
                    key={m.id}
                    data-testid="match-row"
                    className="cursor-pointer border-b border-line last:border-0 hover:bg-line/40"
                    onClick={() => onOpen(m)}
                  >
                    <td className="py-2 pr-3 whitespace-nowrap">
                      <button type="button" className="num hover:underline" aria-label={`Open match ${formatDate(m.date)}`}>{formatDate(m.date)}</button>
                    </td>
                    <td className="max-w-40 truncate py-2 pr-3 text-small text-muted-foreground">{clubName(m.clubId)}</td>
                    <td className="py-2 pr-3 text-small text-muted-foreground">{capital(m.side || '—')}</td>
                    <td className="num py-2 pr-3 whitespace-nowrap">{scoreText(m.sets)}</td>
                    <td className="py-2 pr-3"><ResultBadge res={res} /></td>
                    <td className="num py-2 pr-3 text-muted-foreground">{percent(gameShare(m))}</td>
                    <td className="py-2 pr-3">{name(m.partner)}</td>
                    <td className="py-2 pr-3">{m.opp1?.playerId || m.opp2?.playerId ? `${name(m.opp1)} · ${name(m.opp2)}` : '—'}</td>
                    <td className="num py-2 pr-3">{level(m.me?.level) || '—'}</td>
                    <td className="py-2 pr-3" onClick={(e) => e.stopPropagation()}>
                      <LevelAfterCell match={m} state={state} setState={setState} />
                    </td>
                    <td className={cn('num py-2 pr-3', change > 0 && 'text-lime', change < 0 && 'text-loss')}>
                      {change === null || change === undefined ? '' : `${change > 0 ? '▲' : change < 0 ? '▼' : ''} ${signed(change)}`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ResultBadge({ res }) {
  return (
    <span
      title={capital(res)}
      className={cn(
        'num inline-flex size-6 items-center justify-center rounded-full text-[13px]',
        res === 'win' && 'bg-lime text-background',
        res === 'loss' && 'bg-loss text-background',
        res === 'tie' && 'bg-line text-foreground',
      )}
    >
      {res[0].toUpperCase()}
    </span>
  )
}

// Shows the level after, or a small box to type it into (Enter saves).
function LevelAfterCell({ match, state, setState }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  if (match.levelAfter !== null && match.levelAfter !== undefined) return <span className="num">{level(match.levelAfter)}</span>

  const commit = () => {
    if (!text.trim()) return
    const res = setLevelAfter(state, match.id, text)
    if (!res.ok) return setError(res.error)
    setError('')
    setText('')
    setState(res.state)
  }
  return (
    <input
      aria-label={`Level after ${formatDate(match.date)}`}
      title={error || 'My level after, once Playtomic updates it. Enter to save.'}
      inputMode="decimal"
      placeholder="add"
      className={cn(inputClass, 'num h-7 w-16 px-2', error && 'border-loss')}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      onBlur={commit}
    />
  )
}
