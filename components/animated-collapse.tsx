"use client"

import { useState, type ReactNode } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"

const TOGGLE_EASE = [0.2, 0, 0, 1] as const

interface AnimatedCollapseProps {
  show: boolean
  /** Keep row height locked on `sm+` (for inline 2-column grid siblings) and fade in place. */
  fadeOnlyOnDesktop?: boolean
  className?: string
  children: ReactNode
}

/** Smooth CSS grid-row collapse with zero JS height-measurement jitter. */
export function AnimatedCollapse({
  show,
  fadeOnlyOnDesktop = false,
  className,
  children,
}: AnimatedCollapseProps) {
  const [settledOpen, setSettledOpen] = useState(show)

  return (
    <div
      aria-hidden={!show}
      inert={!show}
      onTransitionEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.propertyName === "grid-template-rows"
        ) {
          setSettledOpen(show)
        }
      }}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-260 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
        show
          ? "grid-rows-[1fr] opacity-100"
          : fadeOnlyOnDesktop
            ? "grid-rows-[0fr] opacity-0 sm:grid-rows-[1fr]"
            : "grid-rows-[0fr] opacity-0",
        className
      )}
    >
      <div
        className={cn(
          "min-h-0",
          show && (settledOpen || fadeOnlyOnDesktop)
            ? "overflow-visible"
            : "overflow-hidden"
        )}
      >
        {children}
      </div>
    </div>
  )
}

interface AnimatedSwapProps {
  activeKey: string
  className?: string
  children: ReactNode
}

/** Crisp enter fade for mutually exclusive panels without unmount height flicker. */
export function AnimatedSwap({
  activeKey,
  className,
  children,
}: AnimatedSwapProps) {
  return (
    <motion.div
      key={activeKey}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: TOGGLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
