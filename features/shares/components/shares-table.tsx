"use client"

import { useCallback, useMemo, useState } from "react"
import { DataTable } from "@/components/data-table/data-table"
import {
  DataTableToolbar,
  TablePagination,
} from "@/components/data-table/data-table-toolbar"
import { ExportDialog } from "@/components/export-dialog"
import type {
  FilterChip,
  FilterOption,
  SortOption,
} from "@/components/data-table/types"
import { useAuthStore } from "@/features/auth/store"
import type { ExcelColumn } from "@/lib/export-excel"
import { usePrivacyStore } from "@/lib/privacy-store"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { createShareColumns, ShareMobileCard } from "../columns"
import { fetchShares } from "../service"
import type { ShareHolding, SharePnlFilter } from "../types"
import { filterAndSortShares, getShareTotals } from "../utils"
import { DeleteShareDialog } from "./delete-share-dialog"
import { ShareFormDialog } from "./share-form-dialog"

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
const SHARE_EXPORT_COLUMNS: ExcelColumn<ShareHolding>[] = [
  { header: "Scrip Name", key: "scriptName", width: 24, value: (s) => s.scriptName },
  { header: "Exchange", key: "exchange", width: 12, value: (s) => s.exchange },
  { header: "Broker", key: "brokerName", width: 18, value: (s) => s.brokerName },
  { header: "Qty", key: "qty", width: 10, numFmt: "#,##0", value: (s) => s.qty },
  { header: "Avg Price (INR)", key: "avgPrice", width: 16, numFmt: "#,##0.00", value: (s) => Number(getShareTotals(s).avgPrice.toFixed(2)) },
  { header: "Avg Value (INR)", key: "avgValue", width: 18, numFmt: "#,##0.00", value: (s) => Number(getShareTotals(s).avgValue.toFixed(2)) },
  { header: "Current Price (INR)", key: "currentPrice", width: 18, numFmt: "#,##0.00", value: (s) => Number(getShareTotals(s).effectiveCurrentPrice.toFixed(2)) },
  { header: "Current Value (INR)", key: "currentValue", width: 18, numFmt: "#,##0.00", value: (s) => Number(getShareTotals(s).currentValue.toFixed(2)) },
  { header: "P&L (INR)", key: "pnl", width: 16, numFmt: "#,##0.00", value: (s) => Number(getShareTotals(s).pnl.toFixed(2)) },
  { header: "P&L (%)", key: "pnlPercent", width: 12, numFmt: "0.00", value: (s) => Number(getShareTotals(s).pnlPercent.toFixed(2)) },
]

const getShareDate = (share: ShareHolding) => share.purchaseDate

/** Shares table backed by Firestore and TanStack Query caching. */
export function SharesTable() {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const revalidate = useRevalidate()
  const queryKey = useMemo(() => ["shares", uid] as const, [uid])

  const { data = [], isLoading, isFetching, isError } = useCachedQuery(
    queryKey,
    () => fetchShares(uid),
    { enabled: Boolean(uid) }
  )

  const showAmount = usePrivacyStore((state) => state.showAmounts)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<SharePnlFilter[]>([])
  const [sort, setSort] = useState("default")
  const [page, setPage] = useState(1)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingShare, setEditingShare] = useState<ShareHolding | null>(null)
  const [deletingShare, setDeletingShare] = useState<ShareHolding | null>(null)

  const handleSaved = useCallback(() => {
    void revalidate(queryKey)
  }, [revalidate, queryKey])

  const handleAdd = useCallback(() => {
    setEditingShare(null)
    setIsFormOpen(true)
  }, [])

  const handleEdit = useCallback((share: ShareHolding) => {
    setEditingShare(share)
    setIsFormOpen(true)
  }, [])

  const handleFormOpenChange = useCallback((open: boolean) => {
    setIsFormOpen(open)
    if (!open) setEditingShare(null)
  }, [])

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setDeletingShare(null)
  }, [])

  const columns = useMemo(
    () =>
      createShareColumns({
        onEdit: handleEdit,
        onDelete: setDeletingShare,
        showAmount,
      }),
    [handleEdit, showAmount]
  )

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

  const emptyMessage =
    data.length === 0
      ? "No shares yet. Add one to start tracking"
      : "No shares match your filters"

  return (
    <div className="flex flex-col gap-6">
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
          setSort("default")
          setPage(1)
        }}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onRefresh={handleSaved}
        isRefreshing={isFetching && !isLoading}
        onExport={() => setIsExportOpen(true)}
        primaryActionLabel="Add share"
        onPrimaryAction={handleAdd}
      />

      <DataTable
        rows={paginatedRows}
        columns={columns}
        getRowId={(share) => share.id}
        renderMobileCard={(share) => (
          <ShareMobileCard
            share={share}
            onEdit={handleEdit}
            onDelete={setDeletingShare}
            showAmount={showAmount}
          />
        )}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        errorMessage={isError ? "Could not load shares. Please try again" : null}
      />

      <div className="flex items-center justify-between gap-3 md:hidden">
        <p className="text-muted-foreground text-sm whitespace-nowrap">
          <span className="text-foreground font-medium tabular-nums">
            {visibleRows.length}
          </span>{" "}
          {visibleRows.length === 1 ? "scrip" : "scrips"}
        </p>
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      <ShareFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        uid={uid}
        share={editingShare}
        existingShares={data}
        onSaved={handleSaved}
      />

      <ExportDialog
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        title="Export shares"
        dateFieldLabel="purchase date"
        rows={visibleRows}
        columns={SHARE_EXPORT_COLUMNS}
        sheetName="Shares"
        fileNamePrefix="shares"
        getDate={getShareDate}
        itemLabel={["scrip", "scrips"]}
      />

      <DeleteShareDialog
        share={deletingShare}
        uid={uid}
        onOpenChange={handleDeleteOpenChange}
        onDeleted={handleSaved}
      />
    </div>
  )
}
