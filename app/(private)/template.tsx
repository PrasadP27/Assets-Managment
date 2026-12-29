"use client"

import type { ReactNode } from "react"
import { motion } from "motion/react"

/** Smoothly fades and lifts each private route segment on navigation. */
export default function PrivateTemplate({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.2, 0, 0, 1] }}
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  )
}
