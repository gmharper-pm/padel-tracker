// Log match (spec, Screens): a new competitive match, mostly with taps.
// The draft lives in App, so switching tabs doesn't lose a half-typed match.
import MatchForm from '@/components/MatchForm'
import { emptyDraft, saveMatch, scoreText } from '@/lib/draft'
import { result } from '@/lib/match'
import { todayKey } from '@/lib/lenses'
import { capital, formatDate } from '@/lib/display'

export default function LogMatch({ state, setState, draft, setDraft, saved, setSaved, onShowMatches }) {
  const current = draft || emptyDraft(state, todayKey())

  const onSave = (match, names) => {
    const res = saveMatch(state, match, names)
    setState(res.state)
    setSaved(res.match)
    setDraft(null) // the next draft picks up the level after, if I just typed one
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="grid gap-[14px]">
      <div className="flex items-baseline justify-between">
        <h2 className="font-heading text-section font-bold uppercase tracking-wide">Log match</h2>
        {draft && (
          <button type="button" className="text-small text-muted-foreground hover:text-foreground" onClick={() => setDraft(null)}>
            Clear form
          </button>
        )}
      </div>
      {saved && (
        <p role="status" className="rounded-card bg-surface px-4 py-3">
          Saved: {capital(result(saved))} {scoreText(saved.sets)} on {formatDate(saved.date)}.{' '}
          <button type="button" className="text-muted-foreground underline hover:text-foreground" onClick={onShowMatches}>
            See matches
          </button>
        </p>
      )}
      <MatchForm
        key={`form-${state.matches.length}`}
        draft={current}
        setDraft={(d) => {
          setDraft(d)
          setSaved(null)
        }}
        state={state}
        setState={setState}
        onSave={onSave}
      />
    </div>
  )
}
