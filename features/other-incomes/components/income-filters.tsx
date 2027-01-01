"use client"

import { FilterIcon } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import {
  INCOME_STATUS_OPTIONS,
  INCOME_TYPE_OPTIONS,
  OWNERSHIP_OPTIONS,
} from "../schemas"
import {
  EMPTY_INCOME_FILTERS,
  countActiveIncomeFilters,
  type IncomeFilters,
} from "../utils"

interface IncomeFilterMenuProps {
  filters: IncomeFilters
  onChange: (next: IncomeFilters) => void
}

/** Toggles a value inside a string union filter array. */
function toggleItem<T extends string>(items: T[], value: T): T[] {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value]
}

/** Filter dropdown and clear button for status, asset type, and ownership. */
export function IncomeFilterMenu({ filters, onChange }: IncomeFilterMenuProps) {
  const activeCount = countActiveIncomeFilters(filters)
  const isActive = activeCount > 0

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Filter income assets"
            aria-pressed={isActive}
            className={cn(
              "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-3 font-display text-sm font-medium whitespace-nowrap transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.97] md:px-3.5",
              isActive
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-card text-foreground hover:bg-muted"
            )}
          >
            <FilterIcon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="translate-y-[0.06em] leading-none">
              {isActive ? `Filter (${activeCount})` : "Filter"}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="min-w-48 rounded-2xl border-0 bg-popover p-1.5 shadow-[var(--shadow-popover)] ring-0"
        >
          <DropdownMenuLabel className="py-1.5">Status</DropdownMenuLabel>
          {INCOME_STATUS_OPTIONS.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={filters.statuses.includes(option.value)}
              onCheckedChange={() =>
                onChange({
                  ...filters,
                  statuses: toggleItem(filters.statuses, option.value),
                })
              }
              className="rounded-xl py-2 pr-8 pl-3 text-sm"
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="py-1.5">Type</DropdownMenuLabel>
          {INCOME_TYPE_OPTIONS.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={filters.types.includes(option.value)}
              onCheckedChange={() =>
                onChange({
                  ...filters,
                  types: toggleItem(filters.types, option.value),
                })
              }
              className="rounded-xl py-2 pr-8 pl-3 text-sm"
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="py-1.5">Ownership</DropdownMenuLabel>
          {OWNERSHIP_OPTIONS.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={filters.ownerships.includes(option.value)}
              onCheckedChange={() =>
                onChange({
                  ...filters,
                  ownerships: toggleItem(filters.ownerships, option.value),
                })
              }
              className="rounded-xl py-2 pr-8 pl-3 text-sm"
            >
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {isActive ? (
        <button
          type="button"
          onClick={() => onChange(EMPTY_INCOME_FILTERS)}
          className="px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          Clear all ({activeCount})
        </button>
      ) : null}
    </div>
  )
}
