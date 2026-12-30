import { SegmentedControl } from "@/components/segmented-control";

export const SIP_INPUT_CLASS =
  "h-11 bg-muted/60 px-3.5 text-sm placeholder:text-muted-foreground/70";

export const SIP_SELECT_CLASS =
  "h-11 w-full min-w-0 appearance-none rounded-2xl border-0 bg-muted/60 px-3.5 text-sm text-foreground outline-none transition-[color,box-shadow,background-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring/40";

/** Renders a labeled form control wrapper on the 4px spacing grid. */
export function SipField({
  id,
  label,
  required = false,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-muted-foreground text-xs font-medium">
        {label}
        {required ? <span className="text-tertiary ml-0.5">*</span> : null}
      </label>
      {children}
    </div>
  );
}

/** Renders a segmented pill toggle for small option sets. */
export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <SegmentedControl
      options={options}
      value={value}
      onChange={onChange}
      variant="muted"
      size="lg"
    />
  );
}
