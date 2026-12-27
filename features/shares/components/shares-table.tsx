"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/data-table/data-table"
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar"
import type {
  FilterChip,
  FilterOption,
  SortOption,
} from "@/components/data-table/types"
import { useAuthStore } from "@/features/auth/store"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { SHARE_COLUMNS, ShareMobileCard, getShareTotals } from "../columns"
import { fetchShares } from "../service"
import type { ShareHolding, SharePnlFilter } from "../types"

const PAGE_SIZE = 5
const PNL_FILTERS: { value: SharePnlFilter; label: string }[] = [
  { value: "profit", label: "Profit" },
  { value: "loss", label: "Loss" },
]
const SORT_OPTIONS: SortOption[] = [
  { value: "default", label: "Default" },
  { value: "current_desc", label: "Highest current value" },
  { value: "pnl_desc", label: "Highest profit" },
  { value: "pnl_asc", label: "Highest loss" },
]

/** Applies search, profit/loss filter, and sort order to a share list. */
function filterAndSortShares(
  rows: ShareHolding[],
  search: string,
  filters: SharePnlFilter[],
  sort: string
): ShareHolding[] {
  const query = search.trim().toLowerCase()
  const filtered = rows.filter((share) => {
    const { pnl } = getShareTotals(share)
    const tag: SharePnlFilter = pnl >= 0 ? "profit" : "loss"
    const matchesFilter = filters.length === 0 || filters.includes(tag)
    const matchesQuery =
      !query ||
      share.scriptName.toLowerCase().includes(query) ||
      share.symbol.toLowerCase().includes(query)
    return matchesFilter && matchesQuery
  })

  if (sort === "current_desc") {
    return [...filtered].sort(
      (a, b) => getShareTotals(b).currentValue - getShareTotals(a).currentValue
    )
  }
  if (sort === "pnl_desc") {
    return [...filtered].sort(
      (a, b) => getShareTotals(b).pnl - getShareTotals(a).pnl
    )
  }
  if (sort === "pnl_asc") {
    return [...filtered].sort(
      (a, b) => getShareTotals(a).pnl - getShareTotals(b).pnl
    )
  }
  return filtered
}

/** Shares table powered by shared TanStack Query caching and pagination. */
export function SharesTable() {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const revalidate = useRevalidate()
  const queryKey = useMemo(() => ["shares", uid] as const, [uid])

  const { data = [], isLoading, isFetching, isError } = useCachedQuery(
    queryKey,
    () => fetchShares(uid),
    { enabled: Boolean(uid) }
  )

  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<SharePnlFilter[]>([])
  const [sort, setSort] = useState("default")
  const [page, setPage] = useState(1)

  const visibleRows = useMemo(
    () => filterAndSortShares(data, search, filters, sort),
    [data, search, filters, sort]
  )

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRows = useMemo(
    () => visibleRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleRows, safePage]
  )

  const toggleFilter = (value: SharePnlFilter) => {
    setPage(1)
    setFilters((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    )
  }

  const filterOptions: FilterOption[] = PNL_FILTERS.map((opt) => ({
    value: opt.value,
    label: opt.label,
    active: filters.includes(opt.value),
    onToggle: () => toggleFilter(opt.value),
  }))

  const activeChips: FilterChip[] = PNL_FILTERS.filter((opt) =>
    filters.includes(opt.value)
  ).map((opt) => ({
    id: opt.value,
    label: opt.label,
    onRemove: () => toggleFilter(opt.value),
  }))

  return (
    <div className="flex flex-col gap-4">
      <DataTableToolbar
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        totalCount={visibleRows.length}
        itemLabel={visibleRows.length === 1 ? "scrip" : "scrips"}
        sortOptions={SORT_OPTIONS}
        sortValue={sort}
        onSortChange={(value) => {
          setSort(value)
          setPage(1)
        }}
        filterOptions={filterOptions}
        activeChips={activeChips}
        onClearFilters={() => {
          setFilters([])
          setPage(1)
        }}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onRefresh={() => void revalidate(queryKey)}
        isRefreshing={isFetching && !isLoading}
        primaryActionLabel="Add share"
        onPrimaryAction={() => toast("Add share form coming next")}
      />

      <DataTable
        rows={paginatedRows}
        columns={SHARE_COLUMNS}
        getRowId={(share) => share.id}
        renderMobileCard={ShareMobileCard}
        isLoading={isLoading}
        emptyMessage="No shares match your filters"
        errorMessage={isError ? "Could not load shares. Please try again" : null}
      />
    </div>
  )
}
