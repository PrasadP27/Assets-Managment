import { cn } from "@/lib/utils"

export const SIP_INPUT_CLASS =
  "h-11 bg-muted/60 px-3.5 text-sm placeholder:text-muted-foreground/70"

export const SIP_SELECT_CLASS =
  "h-11 w-full min-w-0 appearance-none rounded-2xl border-0 bg-muted/60 px-3.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring/40"

/** Renders a labeled form control wrapper on the 4px spacing grid. */
export function SipField({
  id,
  label,
  required = false,
  children,
}: {
  id?: string
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
        {required ? <span className="ml-0.5 text-tertiary">*</span> : null}
      </label>
      {children}
    </div>
  )
}

/** Renders a segmented pill toggle for small option sets. */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="grid h-11 auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-muted/60 p-1">
      {options.map((option) => {
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-xl text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
