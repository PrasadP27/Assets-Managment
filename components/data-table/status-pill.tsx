import { cn } from "@/lib/utils";
import type { StatusTone } from "./types";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-primary-soft text-emerald-900 dark:text-primary",
  warning: "bg-comp-2-soft text-amber-900 dark:text-comp-2",
  danger: "bg-tertiary-soft text-rose-900 dark:text-tertiary",
  neutral: "bg-neutral-200/80 text-neutral-600 dark:bg-muted dark:text-muted-foreground",
};

/** Compact borderless status badge with high contrast in light and dark modes. */
export function StatusPill({
  tone,
  children,
  className,
}: {
  tone: StatusTone;
  children: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xl px-3 py-1 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
