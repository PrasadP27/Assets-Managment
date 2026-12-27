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
import { FD_COLUMNS, FD_STATUS_META, FdMobileCard } from "../columns"
import { fetchFds } from "../service"
import type { FdStatus, FixedDeposit } from "../types"

const PAGE_SIZE = 5
const ALL_STATUSES: FdStatus[] = ["active", "maturing", "matured"]
const SORT_OPTIONS: SortOption[] = [
  { value: "default", label: "Default" },
  { value: "principal_desc", label: "Highest principal" },
  { value: "rate_desc", label: "Highest rate" },
  { value: "maturity_asc", label: "Maturity soonest" },
]

/** Applies search, status filter, and sort order to an FD list. */
function filterAndSortFds(
  rows: FixedDeposit[],
  search: string,
  statuses: FdStatus[],
  sort: string
): FixedDeposit[] {
  const query = search.trim().toLowerCase()
  const filtered = rows.filter((fd) => {
    const matchesStatus = statuses.length === 0 || statuses.includes(fd.status)
    const matchesQuery =
      !query ||
      fd.bank.toLowerCase().includes(query) ||
      fd.fdNumber.toLowerCase().includes(query) ||
      fd.accountHolder.toLowerCase().includes(query)
    return matchesStatus && matchesQuery
  })

  if (sort === "principal_desc") {
    return [...filtered].sort((a, b) => b.principal - a.principal)
  }
  if (sort === "rate_desc") {
    return [...filtered].sort((a, b) => b.interestRate - a.interestRate)
  }
  if (sort === "maturity_asc") {
    return [...filtered].sort((a, b) =>
      a.maturityDate.localeCompare(b.maturityDate)
    )
  }
  return filtered
}

/** Fixed Deposits table powered by shared TanStack Query caching and pagination. */
export function FdsTable() {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const revalidate = useRevalidate()
  const queryKey = useMemo(() => ["fds", uid] as const, [uid])

  const { data = [], isLoading, isFetching, isError } = useCachedQuery(
    queryKey,
    () => fetchFds(uid),
    { enabled: Boolean(uid) }
  )

  const [search, setSearch] = useState("")
  const [statuses, setStatuses] = useState<FdStatus[]>([])
  const [sort, setSort] = useState("default")
  const [page, setPage] = useState(1)

  const visibleRows = useMemo(
    () => filterAndSortFds(data, search, statuses, sort),
    [data, search, statuses, sort]
  )

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRows = useMemo(
    () => visibleRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleRows, safePage]
  )

  const toggleStatus = (status: FdStatus) => {
    setPage(1)
    setStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((item) => item !== status)
        : [...prev, status]
    )
  }

  const filterOptions: FilterOption[] = ALL_STATUSES.map((status) => ({
    value: status,
    label: FD_STATUS_META[status].label,
    active: statuses.includes(status),
    onToggle: () => toggleStatus(status),
  }))

  const activeChips: FilterChip[] = statuses.map((status) => ({
    id: status,
    label: FD_STATUS_META[status].label,
    onRemove: () => toggleStatus(status),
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
        itemLabel={visibleRows.length === 1 ? "deposit" : "deposits"}
        sortOptions={SORT_OPTIONS}
        sortValue={sort}
        onSortChange={(value) => {
          setSort(value)
          setPage(1)
        }}
        filterOptions={filterOptions}
        activeChips={activeChips}
        onClearFilters={() => {
          setStatuses([])
          setPage(1)
        }}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onRefresh={() => void revalidate(queryKey)}
        isRefreshing={isFetching && !isLoading}
        primaryActionLabel="Add FD"
        onPrimaryAction={() => toast("Add FD form coming next")}
      />

      <DataTable
        rows={paginatedRows}
        columns={FD_COLUMNS}
        getRowId={(fd) => fd.id}
        renderMobileCard={FdMobileCard}
        isLoading={isLoading}
        emptyMessage="No fixed deposits match your filters"
        errorMessage={isError ? "Could not load fixed deposits. Please try again" : null}
      />
    </div>
  )
}
