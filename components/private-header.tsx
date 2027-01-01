"use client";

import { Blobatar } from "@blobatar/react";
import { useGaze } from "@blobatar/react/gaze";
import "blobatar/gaze.css";
import "blobatar/motion.css";
import { /* BellIcon, */ EyeIcon, EyeOffIcon, MoonIcon, SunIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuthStore } from "@/features/auth/store";
import { usePrivacyStore } from "@/lib/privacy-store";
import { cn } from "@/lib/utils";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/fds": "Fixed Deposits",
  "/sips": "SIPs",
  "/shares": "Shares",
  "/other-incomes": "Other incomes",
  "/profile": "Profile",
};

/** Resolves a pathname into its display heading. */
function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname === "/other-incomes/new") return "Add asset";
  if (pathname.startsWith("/other-incomes/") && pathname.endsWith("/edit")) {
    return "Edit asset";
  }
  if (pathname.startsWith("/other-incomes/")) return "Asset details";
  const segment = pathname.split("/").filter(Boolean).pop();
  if (!segment) return "Dashboard";
  return segment
    .replaceAll("-", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Renders the active route title so only the heading re-renders on navigation. */
function PageTitle() {
  const pathname = usePathname();
  return (
    <motion.h1
      key={pathname}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
      className="header-text min-w-0 translate-y-[0.06em] truncate text-xl leading-[1.2] tracking-[-0.02em] sm:ml-1 sm:text-[28px] md:text-4xl"
    >
      {getPageTitle(pathname)}
    </motion.h1>
  );
}

const BLOB_PALETTES = [
  {
    bg: "var(--primary-soft)",
    head: "var(--primary)",
    eye: "var(--neutral-900)",
  },
  {
    bg: "var(--brand-secondary-soft)",
    head: "var(--brand-secondary)",
    eye: "var(--foreground)",
  },
  {
    bg: "var(--tertiary-soft)",
    head: "var(--tertiary)",
    eye: "var(--neutral-900)",
  },
  { bg: "var(--comp-1-soft)", head: "var(--comp-1)", eye: "var(--foreground)" },
  {
    bg: "var(--comp-2-soft)",
    head: "var(--comp-2)",
    eye: "var(--neutral-900)",
  },
] as const;

/** Picks a deterministic brand palette entry from a user seed string. */
function getBlobPalette(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return BLOB_PALETTES[hash % BLOB_PALETTES.length];
}

/** Renders a deterministic, continuously animated Blobatar with pointer gaze tracking. */
export function UserAvatar({
  size = 44,
  className = "size-9 sm:size-11",
}: {
  size?: number;
  className?: string;
}) {
  const seed = useAuthStore(
    (state) => state.user?.uid ?? state.user?.email ?? "asset-flow-user",
  );
  const palette = getBlobPalette(seed);
  const { ref } = useGaze({ travel: 3, lookAt: "pointer" });

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center [&>*]:size-full",
        className,
      )}
    >
      <Blobatar
        ref={ref}
        name={seed}
        size={size}
        traits={{ shape: 0.11 }}
        background="circle"
        palette={palette}
        animate="always"
        title="Profile"
        className="shrink-0"
      />
    </div>
  );
}

const emptySubscribe = () => () => {};
const ICON_EASE = [0.4, 0, 0.2, 1] as const;

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/** Two-state Light / Dark theme toggle with top-right circular view transition and icon animation. */
function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isDark = mounted && resolvedTheme === "dark";

  /** Switches theme using a top-right circular clip-path view transition when supported. */
  function handleToggle() {
    const next = isDark ? "light" : "dark";
    const doc = document as ViewTransitionDocument;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduced) {
      setTheme(next);
      return;
    }

    const root = document.documentElement;
    root.classList.add("theme-transition");
    const transition = doc.startViewTransition(() => {
      root.classList.toggle("dark", next === "dark");
      root.classList.toggle("light", next === "light");
      root.style.colorScheme = next;
      flushSync(() => setTheme(next));
    });
    transition.finished
      .catch(() => {})
      .finally(() => root.classList.remove("theme-transition"));
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Light mode" : "Dark mode"}
      className="bg-card text-foreground hover:bg-muted focus-visible:outline-primary relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95 sm:size-11 sm:rounded-2xl"
    >
      <span className="relative flex size-4 items-center justify-center sm:size-5">
        {mounted ? (
          <AnimatePresence initial={false} mode="sync">
            <motion.span
              key={isDark ? "sun" : "moon"}
              initial={{ opacity: 0, rotate: isDark ? -90 : 90, scale: 0.6 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: isDark ? 90 : -90, scale: 0.6 }}
              transition={{ duration: 0.45, ease: ICON_EASE }}
              className="absolute inset-0 flex items-center justify-center"
            >
              {isDark ? (
                <SunIcon className="size-4 sm:size-5" strokeWidth={1.75} />
              ) : (
                <MoonIcon className="size-4 sm:size-5" strokeWidth={1.75} />
              )}
            </motion.span>
          </AnimatePresence>
        ) : (
          <MoonIcon className="size-4 sm:size-5" strokeWidth={1.75} />
        )}
      </span>
    </button>
  );
}

/** Global header button toggling monetary amount visibility with blink micro-animation. */
function AmountsToggle() {
  const showAmounts = usePrivacyStore((state) => state.showAmounts);
  const toggleAmounts = usePrivacyStore((state) => state.toggleAmounts);

  return (
    <button
      type="button"
      onClick={toggleAmounts}
      aria-label={showAmounts ? "Hide amounts" : "Show amounts"}
      aria-pressed={!showAmounts}
      title={showAmounts ? "Hide amounts" : "Show amounts"}
      className={
        showAmounts
          ? "bg-card text-foreground hover:bg-muted focus-visible:outline-primary relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95 sm:size-11 sm:rounded-2xl"
          : "bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-primary relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95 sm:size-11 sm:rounded-2xl"
      }
    >
      <span className="relative flex size-4 items-center justify-center sm:size-5">
        <AnimatePresence initial={false} mode="sync">
          <motion.span
            key={showAmounts ? "visible" : "hidden"}
            initial={{ opacity: 0, scaleY: 0.2, scaleX: 0.85 }}
            animate={{ opacity: 1, scaleY: 1, scaleX: 1 }}
            exit={{ opacity: 0, scaleY: 0.2, scaleX: 0.85 }}
            transition={{ duration: 0.35, ease: ICON_EASE }}
            className="absolute inset-0 flex items-center justify-center"
          >
            {showAmounts ? (
              <EyeIcon className="size-4 sm:size-5" strokeWidth={1.75} />
            ) : (
              <EyeOffIcon className="size-4 sm:size-5" strokeWidth={1.75} />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

/** Persistent private-area header with page title, quick actions, and profile avatar. */
export function PrivateHeader() {
  return (
    <header className="bg-background/90 sticky top-0 z-20 mt-3 mb-5 flex h-16 w-full shrink-0 items-center justify-between gap-2 px-3 backdrop-blur-md sm:h-20 sm:gap-4 sm:px-4 md:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <SidebarTrigger className="bg-card size-9 shrink-0 rounded-xl sm:size-10 md:hidden" />
        <PageTitle />
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <AmountsToggle />
        <ThemeToggle />
        {/* TODO: re-enable when Notification page is ready
        <button
          type="button"
          aria-label="Notifications"
          className="bg-card text-foreground hover:bg-muted focus-visible:outline-primary flex size-9 shrink-0 items-center justify-center rounded-xl transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95 sm:size-11 sm:rounded-2xl"
        >
          <BellIcon className="size-4 sm:size-5" strokeWidth={1.75} />
        </button>
        */}
        <Link
          href="/profile"
          aria-label="Profile"
          className="focus-visible:outline-primary rounded-full transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-95"
        >
          <UserAvatar />
        </Link>
      </div>
    </header>
  );
}
