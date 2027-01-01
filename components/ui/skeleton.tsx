import { cn } from "cn"
import type { ComponentProps } from "react"

/** Borderless shimmering placeholder block matching Asset Flow surface radii. */
function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("skeleton-shimmer rounded-2xl bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
