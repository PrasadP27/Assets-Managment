"use client";

import {
  Building2Icon,
  ChartCandlestick,
  ChartNoAxesCombined,
  ChevronRight,
  ChevronsRightIcon,
  LandmarkIcon,
  Loader2Icon,
  LogOutIcon,
  // PieChartIcon, // TODO: re-enable when Dashboard page is ready
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentProps, type ReactElement } from "react";
import { toast } from "sonner";

import { AppLogo } from "@/components/app-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { logout } from "@/features/auth/service";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  // { title: "Dashboard", href: "/dashboard", icon: PieChartIcon }, // TODO: add Dashboard page
  { title: "FDs", href: "/fds", icon: LandmarkIcon },
  { title: "SIPs", href: "/sips", icon: ChartNoAxesCombined },
  { title: "Shares", href: "/shares", icon: ChartCandlestick },
  { title: "Other incomes", href: "/other-incomes", icon: Building2Icon },
];

const LABEL_BASE_CLASS =
  "min-w-0 whitespace-nowrap transition-[opacity,transform] ease-[cubic-bezier(0.2,0,0,1)]";

/** Returns visibility classes so labels fade in after expansion and fade out before collapse. */
function labelVisibilityClass(isCollapsed: boolean) {
  return isCollapsed
    ? "pointer-events-none -translate-x-1 opacity-0 duration-150"
    : "translate-x-0 opacity-100 delay-75 duration-200";
}

/** Controlled tooltip that only opens while collapsed without unmounting its trigger. */
function RailTooltip({
  label,
  enabled,
  children,
}: {
  label: string;
  enabled: boolean;
  children: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  if (!enabled && open) setOpen(false);

  return (
    <Tooltip
      open={enabled && open}
      onOpenChange={(next) => setOpen(enabled && next)}
      disableHoverableContent
    >
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {enabled && (
        <TooltipContent side="right" align="center">
          {label}
        </TooltipContent>
      )}
    </Tooltip>
  );
}

/** Single sidebar navigation link whose icon stays anchored across open/close transitions. */
function RailNavLink({
  item,
  isActive,
  isCollapsed,
  onNavigate,
}: {
  item: NavItem;
  isActive: boolean;
  isCollapsed: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;

  return (
    <RailTooltip label={item.title} enabled={isCollapsed}>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={isActive ? "page" : undefined}
        aria-label={isCollapsed ? item.title : undefined}
        className={cn(
          "group/nav focus-visible:outline-primary flex h-12 w-full items-center overflow-hidden rounded-2xl transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98]",
          isActive
            ? "bg-foreground text-background"
            : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
        )}
      >
        <span className="flex size-12 shrink-0 items-center justify-center">
          <Icon className="size-5 shrink-0" strokeWidth={1.75} />
        </span>
        <span
          aria-hidden={isCollapsed}
          className={cn(
            LABEL_BASE_CLASS,
            "flex flex-1 items-center justify-between gap-2 pr-3",
            labelVisibilityClass(isCollapsed),
          )}
        >
          <span className="font-display truncate text-sm font-medium">
            {item.title}
          </span>
          <ChevronRight
            className={cn(
              "size-4 shrink-0 transition-[color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] group-hover/nav:translate-x-0.5",
              isActive
                ? "text-background/70 group-hover/nav:text-background"
                : "text-muted-foreground/70 group-hover/nav:text-foreground",
            )}
            strokeWidth={1.75}
          />
        </span>
      </Link>
    </RailTooltip>
  );
}

/** Navigation list that subscribes to `usePathname` so only links re-render on route changes. */
function SidebarNav({
  isCollapsed,
  onNavigate,
}: {
  isCollapsed: boolean;
  onNavigate: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-2">
      {NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <RailNavLink
            key={item.href}
            item={item}
            isActive={isActive}
            isCollapsed={isCollapsed}
            onNavigate={onNavigate}
          />
        );
      })}
    </nav>
  );
}

/** Collapsible borderless icon-rail sidebar with Asset Flow routes and logout. */
export function AppSidebar({
  className,
  ...props
}: ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const { state, isMobile, setOpenMobile, toggleSidebar } = useSidebar();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const isCollapsed = state === "collapsed" && !isMobile;

  /** Closes the mobile drawer after selecting a route. */
  function handleNavigate() {
    if (isMobile) setOpenMobile(false);
  }

  /** Signs out via Firebase Auth and returns to the login route. */
  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      setConfirmLogoutOpen(false);
      router.replace("/login");
    } catch {
      toast.error("Could not sign out. Please try again");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <Sidebar
      collapsible="icon"
      className={cn("group-data-[side=left]:border-r-0", className)}
      {...props}
    >
      <SidebarHeader className="relative flex-row items-center px-4 pt-6 pb-6">
        <div className="flex h-12 w-full items-center overflow-hidden">
          <span className="flex size-12 shrink-0 items-center justify-center">
            <AppLogo />
          </span>
          <span
            aria-hidden={isCollapsed}
            className={cn(
              LABEL_BASE_CLASS,
              "font-display text-foreground truncate pr-3 text-base font-medium",
              labelVisibilityClass(isCollapsed),
            )}
          >
            Asset Flow
          </span>
        </div>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!isCollapsed}
          className="bg-sidebar-accent text-muted-foreground hover:text-foreground absolute top-8 -right-4 z-20 hidden size-8 items-center justify-center rounded-xl transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-neutral-300/60 active:scale-95 md:flex dark:hover:bg-neutral-700"
        >
          <ChevronsRightIcon
            className={cn(
              "size-4 transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
              !isCollapsed && "rotate-180",
            )}
            strokeWidth={1.75}
          />
        </button>
      </SidebarHeader>

      <SidebarContent className="px-4 py-1">
        <SidebarNav isCollapsed={isCollapsed} onNavigate={handleNavigate} />
      </SidebarContent>

      <SidebarFooter className="px-4 pt-4 pb-6">
        <RailTooltip label="Sign out" enabled={isCollapsed}>
          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
            disabled={signingOut}
            aria-label="Sign out"
            className="bg-tertiary-soft hover:bg-tertiary/25 dark:text-tertiary dark:hover:bg-tertiary/20 flex h-12 w-full items-center overflow-hidden rounded-2xl text-rose-900 transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.98] disabled:opacity-60 dark:hover:text-rose-300"
          >
            <span className="flex size-12 shrink-0 items-center justify-center">
              <LogOutIcon className="size-5 shrink-0" strokeWidth={1.75} />
            </span>
            <span
              aria-hidden={isCollapsed}
              className={cn(
                LABEL_BASE_CLASS,
                "font-display truncate pr-3 text-sm font-medium",
                labelVisibilityClass(isCollapsed),
              )}
            >
              {signingOut ? "Signing out" : "Sign out"}
            </span>
          </button>
        </RailTooltip>
      </SidebarFooter>

      <Dialog
        open={confirmLogoutOpen}
        onOpenChange={(open) => {
          if (!signingOut) setConfirmLogoutOpen(open);
        }}
      >
        <DialogContent className="p-6 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Sign out</DialogTitle>
            <DialogDescription>
              Are you sure you want to sign out of Asset Flow?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              disabled={signingOut}
              onClick={() => setConfirmLogoutOpen(false)}
              className="bg-muted/60 hover:bg-muted h-10 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              className="bg-tertiary-soft hover:bg-tertiary/25 dark:text-tertiary dark:hover:bg-tertiary/20 h-10 rounded-xl text-rose-900 dark:hover:text-rose-300"
            >
              {signingOut ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : null}
              {signingOut ? "Signing out" : "Sign out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sidebar>
  );
}
