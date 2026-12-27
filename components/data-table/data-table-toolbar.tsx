"use client"

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { FilterChip, FilterOption, SortOption } from "./types"

interface ToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  totalCount: number
  itemLabel: string
  sortOptions?: SortOption[]
  sortValue?: string
  onSortChange?: (value: string) => void
  filterOptions?: FilterOption[]
  activeChips?: FilterChip[]
  onClearFilters?: () => void
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  onRefresh?: () => void
  isRefreshing?: boolean
  primaryActionLabel?: string
  onPrimaryAction?: () => void
}

/** Search, sort, filter chips, refresh, primary CTA, and pagination controls for `DataTable`. */
export function DataTableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search",
  totalCount,
  itemLabel,
  sortOptions,
  sortValue,
  onSortChange,
  filterOptions,
  activeChips = [],
  onClearFilters,
  page,
  totalPages,
  onPageChange,
  onRefresh,
  isRefreshing = false,
  primaryActionLabel,
  onPrimaryAction,
}: ToolbarProps) {
  const currentSort = sortOptions?.find((opt) => opt.value === sortValue)
  const canPrev = page > 1
  const canNext = page < totalPages

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 sm:flex-nowrap">
          <div className="relative w-full max-w-xs min-w-[180px]">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-11 w-full rounded-2xl bg-card pr-4 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
          </div>
          <p className="shrink-0 text-sm text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">
              {totalCount}
            </span>{" "}
            {itemLabel}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex h-11 items-center gap-2 rounded-2xl px-3.5 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-card hover:text-foreground disabled:opacity-50"
            >
              <RefreshCwIcon
                className={cn("size-4", isRefreshing && "animate-spin")}
                strokeWidth={1.75}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          )}
          {sortOptions && onSortChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex h-11 items-center gap-2 rounded-2xl bg-card px-4 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-muted"
                >
                  <SlidersHorizontalIcon className="size-4" strokeWidth={1.75} />
                  <span>Sort: {currentSort?.label ?? "Default"}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="min-w-44 rounded-2xl border-0 bg-popover p-1.5 shadow-[var(--shadow-popover)]"
              >
                {sortOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => onSortChange(option.value)}
                    className="rounded-xl px-3 py-2 text-sm"
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="flex h-11 items-center gap-2 rounded-2xl bg-foreground px-4 font-display text-sm font-medium text-background transition-opacity duration-200 hover:opacity-90"
            >
              <PlusIcon className="size-4" strokeWidth={2} />
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {filterOptions && filterOptions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Filter rows"
                  className="flex size-10 items-center justify-center rounded-xl bg-card text-foreground transition-colors duration-200 hover:bg-muted"
                >
                  <FilterIcon className="size-4" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="min-w-44 rounded-2xl border-0 bg-popover p-1.5 shadow-[var(--shadow-popover)]"
              >
                {filterOptions.map((option) => (
                  <DropdownMenuCheckboxItem
                    key={option.value}
                    checked={option.active}
                    onCheckedChange={option.onToggle}
                    className="rounded-xl py-2 pr-3 pl-8 text-sm"
                  >
                    {option.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {activeChips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-card pr-1.5 pl-3 text-xs font-medium text-foreground"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label} filter`}
                className="flex size-5 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground"
              >
                <XIcon className="size-3" strokeWidth={2} />
              </button>
            </span>
          ))}
          {activeChips.length > 0 && onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Clear all ({activeChips.length})
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="mr-1 text-sm text-muted-foreground tabular-nums">
            <span className="font-medium text-foreground">{page}</span> of{" "}
            {totalPages}
          </span>
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="flex size-9 items-center justify-center rounded-xl bg-card text-foreground transition-colors duration-200 hover:bg-muted disabled:opacity-40"
          >
            <ChevronLeftIcon className="size-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="flex size-9 items-center justify-center rounded-xl bg-card text-foreground transition-colors duration-200 hover:bg-muted disabled:opacity-40"
          >
            <ChevronRightIcon className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  )
}
