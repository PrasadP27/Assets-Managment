"use client"

import {
  ChevronDownIcon,
  LandmarkIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  TrendingUpIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SipsTab } from "../types"

interface SipsToolbarProps {
  tab: SipsTab
  onTabChange: (tab: SipsTab) => void
  rdCount: number
  mfCount: number
  search: string
  onSearchChange: (value: string) => void
  onRefresh: () => void
  isRefreshing: boolean
  onAddRd: () => void
  onAddMf: () => void
}

/** Borderless toolbar with All/RD/MF filter tabs, search, refresh, and Add dropdown. */
export function SipsToolbar({
  tab,
  onTabChange,
  rdCount,
  mfCount,
  search,
  onSearchChange,
  onRefresh,
  isRefreshing,
  onAddRd,
  onAddMf,
}: SipsToolbarProps) {
  const tabs: { value: SipsTab; label: string; count: number }[] = [
    { value: "all", label: "All", count: rdCount + mfCount },
    { value: "rd", label: "RDs", count: rdCount },
    { value: "mf", label: "Mutual funds", count: mfCount },
  ]

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label="Filter SIP investments"
          className="inline-flex h-11 items-center gap-1 rounded-2xl bg-card p-1"
        >
          {tabs.map((item) => {
            const active = tab === item.value
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(item.value)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{item.label}</span>
                <span className="tabular-nums opacity-75">{item.count}</span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search"
            aria-label="Search RDs and mutual funds"
            className="h-11 bg-card pl-10 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="Refresh investments"
          onClick={onRefresh}
          className="size-11 rounded-2xl bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <RefreshCwIcon
            className={cn("size-4", isRefreshing && "animate-spin")}
            strokeWidth={1.75}
          />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              className="h-11 gap-2 rounded-2xl bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
            >
              <PlusIcon className="size-4" strokeWidth={2} />
              <span>Add</span>
              <ChevronDownIcon className="size-4 opacity-75" strokeWidth={1.75} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 min-w-48 ring-0">
            <DropdownMenuItem onSelect={onAddRd}>
              <LandmarkIcon strokeWidth={1.75} />
              Recurring deposit (RD)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onAddMf}>
              <TrendingUpIcon strokeWidth={1.75} />
              Mutual fund
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
