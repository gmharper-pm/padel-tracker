// Small tap targets: a row of pills where one (or none) is picked.
// Picked pills are a lighter navy with white text: lime is kept for wins and gains (DESIGN.md).
import { cn } from 'cn'

export function Pill({ on, className, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(
        'rounded-full border px-3 py-1 text-[13px] transition-colors',
        on ? 'border-foreground bg-foreground text-background' : 'border-line text-muted-foreground hover:text-foreground',
        className,
      )}
      {...props}
    />
  )
}

// Clicking the picked pill again clears it, unless `required`.
export function Choice({ label, options, value, onChange, required = false, className, pillClassName }) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((o) => {
        const v = typeof o === 'object' ? o.value : o
        const text = typeof o === 'object' ? o.label : String(o)
        return (
          <Pill key={String(v)} on={value === v} className={pillClassName} onClick={() => onChange(value === v && !required ? null : v)}>
            {text}
          </Pill>
        )
      })}
    </div>
  )
}

export function Field({ label, children, className }) {
  return (
    <div className={cn('grid gap-1.5', className)}>
      <span className="label">{label}</span>
      {children}
    </div>
  )
}

export const inputClass =
  'h-9 rounded-lg border border-line bg-background px-3 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:border-muted-foreground focus:outline-none'
