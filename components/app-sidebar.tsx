"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, type ComponentProps } from "react"
import {
  Building2Icon,
  ChartCandlestick,
  ChartNoAxesCombined,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  LandmarkIcon,
  LogOutIcon,
  PieChartIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { logout } from "@/features/auth/service"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface NavItem {
  title: string
  href: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: PieChartIcon },
  { title: "FDs", href: "/fds", icon: LandmarkIcon },
  { title: "SIPs", href: "/sips", icon: ChartNoAxesCombined },
  { title: "Shares", href: "/shares", icon: ChartCandlestick },
  { title: "Other incomes", href: "/other-incomes", icon: Building2Icon },
]

/** Circular monochrome wavy emblem for Asset Flow. */
function WaveLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("size-10 shrink-0", className)}
    >
      <clipPath id="asset-flow-logo-clip">
        <circle cx="20" cy="20" r="18" />
      </clipPath>
      <g
        clipPath="url(#asset-flow-logo-clip)"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      >
        <path d="M-2 9 Q10 4 20 9 T42 9" />
        <path d="M-2 15 Q10 10 20 15 T42 15" />
        <path d="M-2 21 Q10 16 20 21 T42 21" />
        <path d="M-2 27 Q10 22 20 27 T42 27" />
        <path d="M-2 33 Q10 28 20 33 T42 33" />
      </g>
    </svg>
  )
}

/** Single sidebar navigation link styled as a squircle icon button when collapsed. */
function RailNavLink({
  item,
  isActive,
  isCollapsed,
  onNavigate,
}: {
  item: NavItem
  isActive: boolean
  isCollapsed: boolean
  onNavigate: () => void
}) {
  const Icon = item.icon
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center rounded-2xl transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        isCollapsed ? "mx-auto size-12 justify-center" : "h-12 w-full gap-3 px-3.5",
        isActive
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.75} />
      {!isCollapsed && (
        <span className="truncate font-display text-sm font-medium">
          {item.title}
        </span>
      )}
      {isCollapsed && <span className="sr-only">{item.title}</span>}
    </Link>
  )

  if (!isCollapsed) return link

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" align="center">
        {item.title}
      </TooltipContent>
    </Tooltip>
  )
}

/** Navigation list that subscribes to `usePathname` so only links re-render on route changes. */
function SidebarNav({
  isCollapsed,
  onNavigate,
}: {
  isCollapsed: boolean
  onNavigate: () => void
}) {
  const pathname = usePathname()

  return (
    <nav aria-label="Main" className="flex flex-col gap-3">
      {NAV_ITEMS.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`)
        return (
          <RailNavLink
            key={item.href}
            item={item}
            isActive={isActive}
            isCollapsed={isCollapsed}
            onNavigate={onNavigate}
          />
        )
      })}
    </nav>
  )
}

/** Collapsible borderless icon-rail sidebar with Asset Flow routes and logout. */
export function AppSidebar({ className, ...props }: ComponentProps<typeof Sidebar>) {
  const router = useRouter()
  const { state, isMobile, setOpenMobile, toggleSidebar } = useSidebar()
  const [signingOut, setSigningOut] = useState(false)
  const isCollapsed = state === "collapsed" && !isMobile

  /** Closes the mobile drawer after selecting a route. */
  function handleNavigate() {
    if (isMobile) setOpenMobile(false)
  }

  /** Signs out via Firebase Auth and returns to the login route. */
  async function handleLogout() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logout()
      router.replace("/login")
    } catch {
      toast.error("Could not sign out. Please try again")
    } finally {
      setSigningOut(false)
    }
  }

  const ToggleIcon = isCollapsed ? ChevronsRightIcon : ChevronsLeftIcon
  const logoutBtn = (
    <button
      type="button"
      onClick={handleLogout}
      disabled={signingOut}
      aria-label="Sign out"
      className={cn(
        "flex items-center rounded-2xl bg-sidebar-accent text-sidebar-foreground transition-colors duration-200 hover:bg-neutral-300/60 disabled:opacity-60 dark:hover:bg-neutral-700",
        isCollapsed ? "mx-auto size-12 justify-center" : "h-12 w-full gap-3 px-3.5"
      )}
    >
      <LogOutIcon className="size-5 shrink-0" strokeWidth={1.75} />
      {!isCollapsed && (
        <span className="truncate text-sm font-medium">
          {signingOut ? "Signing out" : "Sign out"}
        </span>
      )}
    </button>
  )

  return (
    <Sidebar
      collapsible="icon"
      className={cn("group-data-[side=left]:border-r-0", className)}
      {...props}
    >
      <SidebarHeader className="relative flex-row items-center px-4 pt-6 pb-8">
        <div
          className={cn(
            "flex items-center gap-3",
            isCollapsed && "w-full justify-center"
          )}
        >
          <WaveLogo className="text-foreground" />
          {!isCollapsed && (
            <span className="truncate font-display text-base font-medium text-foreground">
              Asset Flow
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-6 -right-3 z-20 hidden size-7 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-foreground transition-colors duration-200 hover:bg-neutral-300/60 md:flex dark:hover:bg-neutral-700"
        >
          <ToggleIcon className="size-3.5" strokeWidth={2} />
        </button>
      </SidebarHeader>

      <SidebarContent className="px-3">
        <SidebarNav isCollapsed={isCollapsed} onNavigate={handleNavigate} />
      </SidebarContent>

      <SidebarFooter className="px-3 pt-4 pb-6">
        {isCollapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>{logoutBtn}</TooltipTrigger>
            <TooltipContent side="right" align="center">
              Sign out
            </TooltipContent>
          </Tooltip>
        ) : (
          logoutBtn
        )}
      </SidebarFooter>
    </Sidebar>
  )
}
