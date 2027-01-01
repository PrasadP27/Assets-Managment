"use client";

import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterIcon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { ExportButton } from "@/components/export-button";
import { RefreshButton } from "@/components/refresh-button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { FilterChip, FilterOption, SortOption } from "./types";

interface ToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  totalCount: number;
  itemLabel: string;
  countMeta?: string;
  sortOptions?: SortOption[];
  sortValue?: string;
  onSortChange?: (value: string) => void;
  filterOptions?: FilterOption[];
  activeChips?: FilterChip[];
  onClearFilters?: () => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  extraActions?: ReactNode;
  leftSlot?: ReactNode;
  onExport?: () => void;
  isExporting?: boolean;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  primaryActionSlot?: ReactNode;
}

/** Reusable count and prev/next pagination control shared between desktop toolbar and mobile footer. */
export function TablePagination({
  page,
  totalPages,
  onPageChange,
  className,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  const canPrev = page > 1;
  const canNext = page < totalPages;
  return (
    <div className={cn("flex shrink-0 items-center gap-2", className)}>
      <span className="text-muted-foreground mr-1 text-sm tabular-nums">
        <span className="text-foreground font-medium">{page}</span> of{" "}
        {totalPages}
      </span>
      <button
        type="button"
        disabled={!canPrev}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
        className="bg-card text-foreground hover:bg-muted flex size-9 items-center justify-center rounded-xl transition-colors duration-200 disabled:opacity-40"
      >
        <ChevronLeftIcon className="size-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        disabled={!canNext}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
        className="bg-card text-foreground hover:bg-muted flex size-9 items-center justify-center rounded-xl transition-colors duration-200 disabled:opacity-40"
      >
        <ChevronRightIcon className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}

/** Search, export, refresh, primary CTA, filter/sort dropdowns, and pagination for `DataTable`. */
export function DataTableToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search",
  totalCount,
  itemLabel,
  countMeta,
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
  extraActions,
  leftSlot,
  onExport,
  isExporting = false,
  primaryActionLabel,
  onPrimaryAction,
  primaryActionSlot,
}: ToolbarProps) {
  const currentSort = sortOptions?.find((opt) => opt.value === sortValue);
  const activeFilterCount =
    filterOptions?.filter((opt) => opt.active).length ?? activeChips.length;
  const isFilterActive = activeFilterCount > 0;
  const isSortActive = Boolean(sortValue && sortValue !== "default");
  const hasActiveControls = isFilterActive || isSortActive;
  const totalActiveCount = activeFilterCount + (isSortActive ? 1 : 0);

  const handleClearAll = () => {
    onClearFilters?.();
    if (isSortActive) onSortChange?.("default");
  };

  const actionControls = (
    <>
      {onExport && (
        <ExportButton
          onClick={onExport}
          isExporting={isExporting}
          className="h-10 rounded-xl px-3 md:h-11 md:rounded-2xl md:px-4"
        />
      )}
      {primaryActionSlot ??
        (primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="bg-foreground font-display text-background flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:opacity-90 active:scale-[0.97] md:h-11 md:gap-2 md:rounded-2xl md:px-4"
          >
            <PlusIcon className="size-4 shrink-0" strokeWidth={2} />
            <span className="translate-y-[0.06em] leading-none">
              {primaryActionLabel}
            </span>
          </button>
        ))}
    </>
  );

  return (
    <div className="flex flex-col gap-3 md:gap-6">
      <div className="flex items-center justify-between gap-2 md:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <SearchIcon
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="bg-card text-foreground placeholder:text-muted-foreground focus-visible:outline-primary h-11 w-full rounded-2xl pr-4 pl-10 text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
            />
          </div>
          <p className="text-muted-foreground hidden shrink-0 text-sm whitespace-nowrap md:block">
            <span className="text-foreground font-medium tabular-nums">
              {totalCount}
            </span>{" "}
            {itemLabel}
            {countMeta ? (
              <span className="tabular-nums"> · {countMeta}</span>
            ) : null}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {extraActions}
          {onRefresh && (
            <RefreshButton onClick={onRefresh} isRefreshing={isRefreshing} />
          )}
          <div className="hidden items-center gap-2 md:flex">
            {actionControls}
          </div>
        </div>
      </div>

      <div
        className={cn(
          "flex items-center justify-between gap-2 md:gap-3",
          leftSlot && "flex-wrap",
        )}
      >
        <div className="flex items-center gap-2">
          {leftSlot}
          {filterOptions && filterOptions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Filter rows"
                  aria-pressed={isFilterActive}
                  className={cn(
                    "flex size-10 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.97] md:w-auto md:px-3.5",
                    isFilterActive
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-card text-foreground hover:bg-muted",
                  )}
                >
                  <FilterIcon className="size-4 shrink-0" strokeWidth={1.75} />
                  <span className="hidden translate-y-[0.06em] leading-none md:inline">
                    Filter
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="bg-popover min-w-44 rounded-2xl border-0 p-1.5 shadow-[var(--shadow-popover)]"
              >
                {filterOptions.map((option) => (
                  <DropdownMenuCheckboxItem
                    key={option.value}
                    checked={option.active}
                    onCheckedChange={option.onToggle}
                    className="rounded-xl py-2 pr-8 pl-3 text-sm transition-colors duration-150"
                  >
                    {option.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {sortOptions && onSortChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Sort rows"
                  aria-pressed={isSortActive}
                  className={cn(
                    "flex size-10 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.97] md:w-auto md:px-3.5",
                    isSortActive
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-card text-foreground hover:bg-muted",
                  )}
                >
                  <SlidersHorizontalIcon
                    className="size-4 shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="hidden translate-y-[0.06em] leading-none md:inline">
                    Sort: {currentSort?.label ?? "Default"}
                  </span>
                  <ChevronDownIcon
                    className="hidden size-4 shrink-0 opacity-75 md:block"
                    strokeWidth={1.75}
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="bg-popover min-w-48 rounded-2xl border-0 p-1.5 shadow-[var(--shadow-popover)]"
              >
                <DropdownMenuRadioGroup
                  value={sortValue ?? "default"}
                  onValueChange={onSortChange}
                >
                  {sortOptions.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      value={option.value}
                      className="rounded-xl py-2 pr-8 pl-3 text-sm transition-colors duration-150"
                    >
                      {option.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {hasActiveControls && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-muted-foreground hover:text-foreground hidden px-2 text-xs font-medium transition-colors duration-150 md:inline-block"
            >
              Clear all ({totalActiveCount})
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 md:hidden">
          {actionControls}
        </div>

        <TablePagination
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
          className="hidden md:flex"
        />
      </div>

      {hasActiveControls && (
        <div className="flex md:hidden">
          <button
            type="button"
            onClick={handleClearAll}
            className="text-muted-foreground hover:text-foreground text-xs font-medium transition-colors duration-150"
          >
            Clear all ({totalActiveCount})
          </button>
        </div>
      )}
    </div>
  );
}
