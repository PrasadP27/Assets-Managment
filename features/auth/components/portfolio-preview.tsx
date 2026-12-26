"use client";

import { motion } from "motion/react";

const SAMPLE_ALLOCATION = [
  {
    label: "Shares",
    amount: "₹7,36,000",
    share: "40%",
    dotClass: "bg-chart-3",
  },
  {
    label: "Mutual funds",
    amount: "₹5,15,200",
    share: "28%",
    dotClass: "bg-chart-2",
  },
  { label: "SIPs", amount: "₹3,31,200", share: "18%", dotClass: "bg-chart-1" },
  {
    label: "Fixed deposits",
    amount: "₹2,57,600",
    share: "14%",
    dotClass: "bg-chart-4",
  },
] as const;

const EASE = [0.2, 0, 0, 1] as const;

/** Static illustrative portfolio allocation card shown in the auth overview panel. */
export function PortfolioPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.12, ease: EASE }}
      className="bg-muted text-foreground rounded-3xl p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-xs font-medium">Net worth</p>
          <p className="font-display mt-1 text-2xl font-semibold tracking-tight tabular-nums">
            ₹18,40,000
          </p>
        </div>
        <span className="text-muted-foreground text-xs font-medium">
          Sample preview
        </span>
      </div>

      <p className="text-muted-foreground mt-2 inline-flex items-center gap-1.5 text-xs font-medium">
        <span className="bg-primary text-primary-foreground rounded-full px-2 py-0.5 tabular-nums">
          +11.4%
        </span>
        <span>vs last quarter</span>
      </p>

      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.55, delay: 0.2, ease: EASE }}
        className="bg-background mt-5 flex h-2 w-full origin-left overflow-hidden rounded-full"
        aria-hidden="true"
      >
        <div className="bg-chart-3 h-full w-[40%]" />
        <div className="bg-chart-2 h-full w-[28%]" />
        <div className="bg-chart-1 h-full w-[18%]" />
        <div className="bg-chart-4 h-full w-[14%]" />
      </motion.div>

      <ul className="mt-5 space-y-1">
        {SAMPLE_ALLOCATION.map((item) => (
          <li
            key={item.label}
            className="hover:bg-card/80 -mx-2 flex items-center justify-between gap-4 rounded-xl px-2 py-2 text-sm transition-colors duration-150"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`size-2 shrink-0 rounded-full ${item.dotClass}`}
                aria-hidden="true"
              />
              <span className="text-text-secondary truncate">{item.label}</span>
            </div>
            <div className="flex shrink-0 items-center gap-4 tabular-nums">
              <span className="text-muted-foreground text-xs">
                {item.share}
              </span>
              <span className="text-foreground min-w-22 text-right font-medium">
                {item.amount}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
