// Type-ahead for a player's name (spec, Log match): matching names show with their counts,
// pick one to reuse it, or keep typing to add someone new. Capitals don't matter.
// Picking a name never fills in their old level: it will likely have changed.
import { useId, useState } from 'react'
import { cn } from 'cn'
import { searchPlayers, findByName, cleanName } from '@/lib/players'
import { countsText } from '@/lib/display'
import { inputClass } from './Choice'

export default function PlayerField({ label, value, onChange, players, matches }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()
  const hits = open ? searchPlayers(players, matches, value) : []
  const exact = cleanName(value) ? findByName(players, value) : null

  const pick = (p) => {
    onChange(p.name)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (!hits.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % hits.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a - 1 + hits.length) % hits.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(hits[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative">
      <input
        className={cn(inputClass, 'w-full')}
        aria-label={`${label} name`}
        role="combobox"
        aria-expanded={hits.length > 0}
        aria-controls={listId}
        autoComplete="off"
        placeholder="Name"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          setActive(0)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {hits.length > 0 && (
        <ul id={listId} role="listbox" className="absolute top-full z-20 mt-1 w-full overflow-hidden rounded-lg bg-line py-1 shadow-lg">
          {hits.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === active}
              className={cn('flex cursor-pointer items-baseline justify-between gap-3 px-3 py-1.5', i === active && 'bg-track')}
              onMouseDown={(e) => {
                e.preventDefault() // keep focus so blur doesn't close the list first
                pick(p)
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{p.name}</span>
              <span className="text-small text-muted-foreground">{countsText(p)}</span>
            </li>
          ))}
        </ul>
      )}
      {cleanName(value) && !exact && !hits.length && <p className="mt-1 text-small text-muted-foreground">New player</p>}
    </div>
  )
}
