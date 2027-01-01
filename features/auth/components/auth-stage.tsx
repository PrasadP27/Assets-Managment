"use client";

import { MotionConfig, motion } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export const AUTH_EASE = [0.22, 1, 0.36, 1] as const;

/** Animates auth route switches with a short fade and rise while respecting reduced motion. */
export function AuthStage({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: AUTH_EASE }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
