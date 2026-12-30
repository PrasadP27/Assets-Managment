"use client"

import type { ReactNode } from "react"
import RubberSegment, { type RubberSegmentSize } from "@/components/rubber-segment"
import { cn } from "@/lib/utils"

interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: ReactNode; icon?: ReactNode }[]
  value: T
  onChange: (value: T) => void
  variant?: "card" | "muted"
  size?: RubberSegmentSize
  equalSlots?: boolean
  fullWidth?: boolean
  className?: string
  ariaLabel?: string
}

/** App-themed wrapper over `RubberSegment` with reduced bounce and consistent font/radii. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = "muted",
  size = "lg",
  equalSlots = true,
  fullWidth = true,
  className,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <RubberSegment
      items={options.map((opt) => ({
        value: opt.value,
        label: opt.label,
        icon: opt.icon,
      }))}
      value={value}
      onChange={(next) => onChange(next as T)}
      trackColor={
        variant === "card"
          ? "var(--card)"
          : "color-mix(in srgb, var(--muted) 60%, transparent)"
      }
      thumbColor="var(--foreground)"
      textColor="var(--foreground)"
      activeTextColor={variant === "card" ? "var(--card)" : "var(--background)"}
      size={size}
      radius={16}
      inset={4}
      equalSlots={equalSlots}
      stretch={24}
      squash={0}
      glide={45}
      aria-label={ariaLabel}
      className={cn(fullWidth && "w-full", className)}
    />
  )
}
