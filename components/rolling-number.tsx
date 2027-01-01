"use client";

import { MASKED_AMOUNT } from "@/lib/privacy-store";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { memo, useEffect, useMemo, useState } from "react";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** GPU-composited vertical 0–9 digit reel inside a clipped `1.15em` window. */
const DigitReel = memo(function DigitReel({
  digit,
  delayMs,
}: {
  digit: number;
  delayMs: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block h-[1.2em] w-[1ch] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)]"
    >
      <span
        className="flex flex-col transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        style={{
          transform: `translate3d(0, -${digit * 10}%, 0)`,
          transitionDelay: `${delayMs}ms`,
        }}
      >
        {DIGITS.map((d) => (
          <span key={d} className="block h-[1.2em] text-center leading-[1.2em]">
            {d}
          </span>
        ))}
      </span>
    </span>
  );
});

interface RollingNumberProps {
  /** Pre-formatted display string (e.g. `₹1,25,000.50`). */
  value: string;
  /** Hides real digits behind `MASKED_AMOUNT` and rolls up from `0` on reveal. */
  masked?: boolean;
  className?: string;
}

/** Optimized odometer-style readout using pure CSS transforms; rolls from `0` on privacy unmask. */
export const RollingNumber = memo(function RollingNumber({
  value,
  masked = false,
  className,
}: RollingNumberProps) {
  const [prevMasked, setPrevMasked] = useState(masked);
  const [settled, setSettled] = useState(!masked);

  if (masked !== prevMasked) {
    setPrevMasked(masked);
    setSettled(false);
  }

  useEffect(() => {
    if (masked || settled) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setSettled(true);
        return;
      }
      inner = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [masked, settled]);

  const chars = useMemo(() => {
    const arr = Array.from(value);
    const delays = new Array<number>(arr.length).fill(0);
    let place = 0;

    for (let i = arr.length - 1; i >= 0; i--) {
      const code = arr[i].charCodeAt(0);
      if (code >= 48 && code <= 57) {
        delays[i] = Math.min(place * 36, 216);
        place += 1;
      }
    }

    return arr.map((ch, i) => {
      const digit = ch.charCodeAt(0) - 48;
      return {
        ch: ch === " " ? "\u00A0" : ch,
        isDigit: digit >= 0 && digit <= 9,
        digit,
        delayMs: delays[i],
        key: arr.length - i,
      };
    });
  }, [value]);

  return (
    <span
      className={cn(
        "relative inline-flex items-center whitespace-nowrap tabular-nums",
        className,
      )}
    >
      <span className="sr-only">{masked ? MASKED_AMOUNT : value}</span>
      <AnimatePresence initial={false} mode="popLayout">
        {masked ? (
          <motion.span
            key="masked"
            aria-hidden="true"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="inline-block h-[1.2em] leading-[1.2em]"
          >
            {MASKED_AMOUNT}
          </motion.span>
        ) : (
          <motion.span
            key="value"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.38, ease: EASE_OUT }}
            className="inline-flex items-center"
          >
            {chars.map((item) =>
              item.isDigit ? (
                <DigitReel
                  key={item.key}
                  digit={settled ? item.digit : 0}
                  delayMs={item.delayMs}
                />
              ) : (
                <span
                  key={item.key}
                  className="inline-block h-[1.2em] leading-[1.2em]"
                >
                  {item.ch}
                </span>
              ),
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
});
