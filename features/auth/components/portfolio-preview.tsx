"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  type TargetAndTransition,
} from "motion/react";
import { usePathname } from "next/navigation";
import { AUTH_EASE } from "./auth-stage";

type AuthMode = "login" | "register" | "forgot";

const MORPH_TRANSITION = { duration: 0.55, ease: AUTH_EASE };
const COPY_TRANSITION = { duration: 0.26, ease: AUTH_EASE };
const CENTER_ORIGIN = {
  transformBox: "fill-box",
  transformOrigin: "center",
} as const;

const OVERVIEW_COPY: Record<AuthMode, { title: string; body: string }> = {
  login: {
    title: "Track every holding in one ledger",
    body: "Monitor shares, fixed deposits, SIPs, and mutual funds with one view of allocation and returns",
  },
  register: {
    title: "Start one ledger for every asset",
    body: "Organize shares, mutual funds, SIPs, fixed deposits, and income in one place",
  },
  forgot: {
    title: "Get back into your ledger",
    body: "Reset your password and return to your portfolio in moments",
  },
};

const POSES: Record<AuthMode, Record<string, TargetAndTransition>> = {
  login: {
    mutedArc: { x: 0, y: 0, rotate: 0, scale: 1 },
    mutedPill: { x: 0, y: 0, rotate: 0, scale: 1 },
    qTL: { x: 0, y: 0, rotate: 0, scale: 1 },
    qBL: { x: 0, y: 0, rotate: 0, scale: 1 },
    qBR: { x: 0, y: 0, rotate: 0, scale: 1 },
    leaf: { x: 0, y: 0, rotate: 0, scale: 1 },
    violet: { x: 0, y: 0, rotate: 0, scale: 1 },
    amber: { x: 0, y: 0, rotate: 0, scale: 1 },
  },
  register: {
    mutedArc: { x: 0, y: -12, rotate: 0, scale: 1 },
    mutedPill: { x: 8, y: 0, rotate: 0, scale: 1 },
    qTL: { x: 0, y: 0, rotate: -90, scale: 1 },
    qBL: { x: 0, y: 0, rotate: 90, scale: 1 },
    qBR: { x: 0, y: 0, rotate: -90, scale: 1 },
    leaf: { x: 0, y: 0, rotate: 90, scale: 1 },
    violet: { x: 172, y: 172, rotate: 0, scale: 0.85 },
    amber: { x: -172, y: -172, rotate: 0, scale: 1.2 },
  },
  forgot: {
    mutedArc: { x: 0, y: -24, rotate: 0, scale: 1 },
    mutedPill: { x: 16, y: 0, rotate: 0, scale: 1 },
    qTL: { x: -12, y: -12, rotate: -180, scale: 1 },
    qBL: { x: -12, y: 0, rotate: 180, scale: 1 },
    qBR: { x: 8, y: -8, rotate: 90, scale: 1 },
    leaf: { x: 8, y: -8, rotate: -90, scale: 1 },
    violet: { x: -80, y: -16, rotate: 0, scale: 1.1 },
    amber: { x: 0, y: -8, rotate: 0, scale: 0.9 },
  },
};

/** Maps the current public auth route path to its overview panel variant. */
function getAuthMode(pathname: string): AuthMode {
  if (pathname.startsWith("/register")) return "register";
  if (pathname.startsWith("/forgot-password")) return "forgot";
  return "login";
}

/** Route-synced headline and morphing AppLogo geometric panel locked within viewport height. */
export function AuthOverviewPanel() {
  const mode = getAuthMode(usePathname());
  const copy = OVERVIEW_COPY[mode];
  const pose = POSES[mode];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={COPY_TRANSITION}
            className="shrink-0 space-y-3"
          >
            <h2 className="header-text max-w-lg text-3xl leading-[1.15] xl:text-4xl">
              {copy.title}
            </h2>
            <p className="subtext max-w-md">{copy.body}</p>
          </motion.div>
        </AnimatePresence>

        <div
          aria-hidden="true"
          className="-mr-8 -mb-8 flex min-h-0 flex-1 items-end justify-end select-none xl:-mr-10 xl:-mb-10"
        >
          <svg
            viewBox="0 0 448 360"
            preserveAspectRatio="xMaxYMax meet"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full max-h-[380px] w-auto max-w-full overflow-visible"
          >
            <motion.path
              d="M0 360 V264 A96 96 0 0 1 96 360 Z"
              fill="var(--muted)"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.mutedArc}
              transition={MORPH_TRANSITION}
            />
            <motion.rect
              x="352"
              y="304"
              width="96"
              height="56"
              rx="28"
              fill="var(--muted)"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.mutedPill}
              transition={MORPH_TRANSITION}
            />
            <motion.path
              d="M112 248 A112 112 0 0 1 224 136 V248 Z"
              fill="color-mix(in srgb, var(--primary) 55%, var(--neutral-900))"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.qTL}
              transition={MORPH_TRANSITION}
            />
            <motion.path
              d="M112 248 A112 112 0 0 0 224 360 V248 Z"
              fill="color-mix(in srgb, var(--primary) 80%, var(--neutral-900))"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.qBL}
              transition={MORPH_TRANSITION}
            />
            <motion.path
              d="M336 248 A112 112 0 0 1 224 360 V248 Z"
              fill="var(--primary)"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.qBR}
              transition={MORPH_TRANSITION}
            />
            <motion.path
              d="M408 148 A84 84 0 0 1 324 232 H240 V148 A84 84 0 0 1 408 148 Z"
              fill="var(--comp-1)"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.leaf}
              transition={MORPH_TRANSITION}
            />
            <motion.circle
              cx="200"
              cy="96"
              r="24"
              fill="var(--brand-secondary)"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.violet}
              transition={MORPH_TRANSITION}
            />
            <motion.circle
              cx="372"
              cy="268"
              r="20"
              fill="var(--comp-2)"
              style={CENTER_ORIGIN}
              initial={false}
              animate={pose.amber}
              transition={MORPH_TRANSITION}
            />
          </svg>
        </div>
      </div>
    </MotionConfig>
  );
}
