"use client"

import { useCallback, useMemo, useState } from "react"
import { DataTable } from "@/components/data-table/data-table"
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar"
import type {
  FilterChip,
  FilterOption,
  SortOption,
} from "@/components/data-table/types"
import { useAuthStore } from "@/features/auth/store"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { createFdColumns, FD_STATUS_META, FdMobileCard } from "../columns"
import { fetchFds } from "../service"
import type { FdStatus, FixedDeposit } from "../types"
import { filterAndSortFds } from "../utils"
import { DeleteFdDialog } from "./delete-fd-dialog"
import { FdFormDialog } from "./fd-form-dialog"

const PAGE_SIZE = 5
const ALL_STATUSES: FdStatus[] = ["active", "maturing", "matured"]
const SORT_OPTIONS: SortOption[] = [
  { value: "default", label: "Default" },
  { value: "principal_desc", label: "Highest principal" },
  { value: "rate_desc", label: "Highest rate" },
  { value: "maturity_asc", label: "Maturity soonest" },
]

/** Fixed Deposits table backed by Firestore and TanStack Query caching. */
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
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingFd, setEditingFd] = useState<FixedDeposit | null>(null)
  const [deletingFd, setDeletingFd] = useState<FixedDeposit | null>(null)

  const handleSaved = useCallback(() => {
    void revalidate(queryKey)
  }, [revalidate, queryKey])

  const handleAdd = useCallback(() => {
    setEditingFd(null)
    setIsFormOpen(true)
  }, [])

  const handleEdit = useCallback((fd: FixedDeposit) => {
    setEditingFd(fd)
    setIsFormOpen(true)
  }, [])

  const handleFormOpenChange = useCallback((open: boolean) => {
    setIsFormOpen(open)
    if (!open) setEditingFd(null)
  }, [])

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setDeletingFd(null)
  }, [])

  const columns = useMemo(
    () => createFdColumns({ onEdit: handleEdit, onDelete: setDeletingFd }),
    [handleEdit]
  )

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

  const emptyMessage =
    data.length === 0
      ? "No fixed deposits yet. Add one to start tracking"
      : "No fixed deposits match your filters"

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
        onRefresh={handleSaved}
        isRefreshing={isFetching && !isLoading}
        primaryActionLabel="Add FD"
        onPrimaryAction={handleAdd}
      />

      <DataTable
        rows={paginatedRows}
        columns={columns}
        getRowId={(fd) => fd.id}
        renderMobileCard={(fd) => (
          <FdMobileCard fd={fd} onEdit={handleEdit} onDelete={setDeletingFd} />
        )}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        errorMessage={
          isError ? "Could not load fixed deposits. Please try again" : null
        }
      />

      <FdFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        uid={uid}
        fd={editingFd}
        onSaved={handleSaved}
      />

      <DeleteFdDialog
        fd={deletingFd}
        uid={uid}
        onOpenChange={handleDeleteOpenChange}
        onDeleted={handleSaved}
      />
    </div>
  )
}
