"use client";

import { Blobatar } from "@blobatar/react";
import "blobatar/motion.css";
import { BellIcon, SettingsIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuthStore } from "@/features/auth/store";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/fds": "FDs",
  "/sips": "SIPs",
  "/shares": "Shares",
  "/other-incomes": "Other incomes",
};

/** Resolves a pathname into its display heading. */
function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname === "/other-incomes/new") return "Add asset";
  if (pathname.startsWith("/other-incomes/") && pathname.endsWith("/edit")) {
    return "Edit asset";
  }
  if (pathname.startsWith("/other-incomes/")) return "Asset history";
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
    <h1 className="header-text min-w-0 truncate text-2xl tracking-tight md:text-[28px]">
      {getPageTitle(pathname)}
    </h1>
  );
}

const BLOB_PALETTES = [
  { bg: "var(--primary-soft)", head: "var(--primary)", eye: "var(--neutral-900)" },
  {
    bg: "var(--brand-secondary-soft)",
    head: "var(--brand-secondary)",
    eye: "var(--foreground)",
  },
  { bg: "var(--tertiary-soft)", head: "var(--tertiary)", eye: "var(--neutral-900)" },
  { bg: "var(--comp-1-soft)", head: "var(--comp-1)", eye: "var(--foreground)" },
  { bg: "var(--comp-2-soft)", head: "var(--comp-2)", eye: "var(--neutral-900)" },
] as const;

/** Picks a deterministic brand palette entry from a user seed string. */
function getBlobPalette(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return BLOB_PALETTES[hash % BLOB_PALETTES.length];
}

/** Renders a deterministic animated Blobatar seeded from the active user. */
function UserAvatar() {
  const seed = useAuthStore(
    (state) => state.user?.uid ?? state.user?.email ?? "asset-flow-user",
  );
  const palette = getBlobPalette(seed);

  return (
    <Blobatar
      name={seed}
      size={44}
      traits={{ shape: 0.11 }}
      background="circle"
      palette={palette}
      animate="hover"
      title="Profile"
      className="shrink-0"
    />
  );
}

/** Persistent private-area header with page title, quick actions, and profile avatar. */
export function PrivateHeader() {
  return (
    <header className="flex h-20 w-full shrink-0 items-center justify-between gap-4 px-4 md:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <SidebarTrigger className="bg-card size-10 shrink-0 rounded-xl md:hidden" />
        <PageTitle />
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          aria-label="Settings"
          className="bg-card text-foreground hover:bg-muted focus-visible:outline-primary flex size-11 items-center justify-center rounded-2xl transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <SettingsIcon className="size-5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          aria-label="Notifications"
          className="bg-card text-foreground hover:bg-muted focus-visible:outline-primary flex size-11 items-center justify-center rounded-2xl transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <BellIcon className="size-5" strokeWidth={1.75} />
        </button>
        <UserAvatar />
      </div>
    </header>
  );
}
