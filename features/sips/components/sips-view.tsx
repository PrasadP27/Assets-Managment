"use client"

import {
  ChevronDownIcon,
  LandmarkIcon,
  PlusIcon,
  TrendingUpIcon,
} from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import {
  DataTableToolbar,
  TablePagination,
} from "@/components/data-table/data-table-toolbar"
import type { FilterOption } from "@/components/data-table/types"
import { ExportDialog } from "@/components/export-dialog"
import { SegmentedControl } from "@/components/segmented-control"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuthStore } from "@/features/auth/store"
import { useBanks } from "@/features/directory/hooks"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { fetchMutualFunds, fetchRds } from "../service"
import type {
  MutualFund,
  RdRecord,
  SipActiveFilter,
  SipCategory,
  SipExportScope,
  SipItem,
} from "../types"
import {
  buildSipExportColumns,
  filterAndSortSipItems,
  getSipStartDate,
} from "../utils"
import { DeleteSipDialog, type DeleteSipTarget } from "./delete-sip-dialog"
import { MfCard } from "./mf-card"
import { MfFormDialog } from "./mf-form-dialog"
import { RdCard } from "./rd-card"
import { RdFormDialog } from "./rd-form-dialog"
import { SipDetailsDialog } from "./sip-details-dialog"

const PAGE_SIZE = 6
const EXPORT_SCOPE_OPTIONS: { value: SipExportScope; label: string }[] = [
  { value: "both", label: "Both" },
  { value: "rd", label: "RD only" },
  { value: "mf", label: "Mutual funds" },
]
const TAB_CATEGORIES: Record<SipExportScope, SipCategory[]> = {
  both: [],
  rd: ["rd"],
  mf: ["sip", "lump_sum"],
}
const ACTIVE_FILTER_OPTIONS: { value: SipActiveFilter; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Not active" },
]

/** Card-based SIPs & RDs view matching the FD toolbar, spacing, pagination, and export pattern. */
export function SipsView() {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const { banks } = useBanks(uid)
  const revalidate = useRevalidate()
  const rdKey = useMemo(() => ["rds", uid] as const, [uid])
  const mfKey = useMemo(() => ["mutual_funds", uid] as const, [uid])

  const rdQuery = useCachedQuery(rdKey, () => fetchRds(uid), {
    enabled: Boolean(uid),
  })
  const mfQuery = useCachedQuery(mfKey, () => fetchMutualFunds(uid), {
    enabled: Boolean(uid),
  })

  const [search, setSearch] = useState("")
  const [tab, setTab] = useState<SipExportScope>("both")
  const [activeFilters, setActiveFilters] = useState<SipActiveFilter[]>([])
  const [page, setPage] = useState(1)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [exportScope, setExportScope] = useState<SipExportScope>("both")
  const [selectedItem, setSelectedItem] = useState<SipItem | null>(null)
  const [isRdOpen, setIsRdOpen] = useState(false)
  const [editingRd, setEditingRd] = useState<RdRecord | null>(null)
  const [isMfOpen, setIsMfOpen] = useState(false)
  const [editingMf, setEditingMf] = useState<MutualFund | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteSipTarget | null>(null)

  const rdList = rdQuery.data ?? []
  const mfList = mfQuery.data ?? []
  const allItems = useMemo<SipItem[]>(
    () => [
      ...(mfQuery.data ?? []).map((data) => ({ kind: "mf" as const, data })),
      ...(rdQuery.data ?? []).map((data) => ({ kind: "rd" as const, data })),
    ],
    [mfQuery.data, rdQuery.data]
  )

  const visibleItems = useMemo(
    () =>
      filterAndSortSipItems(
        allItems,
        search,
        TAB_CATEGORIES[tab],
        "default",
        banks,
        activeFilters
      ),
    [allItems, search, tab, banks, activeFilters]
  )

  const toggleActiveFilter = (value: SipActiveFilter) => {
    setPage(1)
    setActiveFilters((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    )
  }

  const filterOptions: FilterOption[] = ACTIVE_FILTER_OPTIONS.map((opt) => ({
    value: opt.value,
    label: opt.label,
    active: activeFilters.includes(opt.value),
    onToggle: () => toggleActiveFilter(opt.value),
  }))

  const exportRows = useMemo(
    () =>
      exportScope === "both"
        ? allItems
        : allItems.filter((item) => item.kind === exportScope),
    [allItems, exportScope]
  )

  const exportColumns = useMemo(() => buildSipExportColumns(banks), [banks])

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = useMemo(
    () => visibleItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleItems, safePage]
  )

  const refreshAll = useCallback(() => {
    void revalidate(rdKey)
    void revalidate(mfKey)
  }, [revalidate, rdKey, mfKey])

  const handleRdSaved = useCallback(() => void revalidate(rdKey), [revalidate, rdKey])
  const handleMfSaved = useCallback(() => void revalidate(mfKey), [revalidate, mfKey])

  const segmentItems = useMemo(
    () => [
      {
        value: "both",
        label: (
          <span className="inline-flex items-center gap-1.5">
            <span>All</span>
            <span className="tabular-nums opacity-75">
              {rdList.length + mfList.length}
            </span>
          </span>
        ),
      },
      {
        value: "rd",
        label: (
          <span className="inline-flex items-center gap-1.5">
            <span>RDs</span>
            <span className="tabular-nums opacity-75">{rdList.length}</span>
          </span>
        ),
      },
      {
        value: "mf",
        label: (
          <span className="inline-flex items-center gap-1.5">
            <span>Mutual funds</span>
            <span className="tabular-nums opacity-75">{mfList.length}</span>
          </span>
        ),
      },
    ],
    [rdList.length, mfList.length]
  )

  const isLoading = rdQuery.isLoading || mfQuery.isLoading
  const isError = rdQuery.isError || mfQuery.isError
  const isRefreshing =
    (rdQuery.isFetching && !rdQuery.isLoading) ||
    (mfQuery.isFetching && !mfQuery.isLoading)
  const countLabel = visibleItems.length === 1 ? "investment" : "investments"

  const addMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-foreground px-3 font-display text-sm font-medium whitespace-nowrap text-background transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:opacity-90 active:scale-[0.97] md:h-11 md:gap-2 md:rounded-2xl md:px-4"
        >
          <PlusIcon className="size-4 shrink-0" strokeWidth={2} />
          <span className="translate-y-[0.06em] leading-none">Add</span>
          <ChevronDownIcon
            className="hidden size-4 shrink-0 opacity-75 md:block"
            strokeWidth={1.75}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 min-w-48 ring-0">
        <DropdownMenuItem
          onSelect={() => {
            setEditingRd(null)
            setIsRdOpen(true)
          }}
        >
          <LandmarkIcon strokeWidth={1.75} />
          Recurring deposit (RD)
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            setEditingMf(null)
            setIsMfOpen(true)
          }}
        >
          <TrendingUpIcon strokeWidth={1.75} />
          Mutual fund
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="flex flex-col gap-6">
      <DataTableToolbar
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        totalCount={visibleItems.length}
        itemLabel={countLabel}
        filterOptions={filterOptions}
        onClearFilters={() => {
          setActiveFilters([])
          setPage(1)
        }}
        leftSlot={
          <SegmentedControl
            ariaLabel="Filter investments"
            options={segmentItems}
            value={tab}
            onChange={(value) => {
              setTab(value as SipExportScope)
              setPage(1)
            }}
            variant="card"
            size="lg"
            equalSlots={false}
            fullWidth={false}
          />
        }
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onRefresh={refreshAll}
        isRefreshing={isRefreshing}
        onExport={() => setIsExportOpen(true)}
        primaryActionSlot={addMenu}
      />

      {isError ? (
        <div className="rounded-3xl bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Could not load investments. Please try again
          </p>
        </div>
      ) : null}

      {!isError && isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 rounded-3xl bg-card" />
          ))}
        </div>
      ) : null}

      {!isError && !isLoading && visibleItems.length === 0 ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">
            {allItems.length === 0
              ? "No RDs or mutual funds yet. Use Add to start tracking"
              : "No investments match your search or filters"}
          </p>
        </div>
      ) : null}

      {!isError && !isLoading && visibleItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paginatedItems.map((item) =>
            item.kind === "mf" ? (
              <MfCard
                key={`mf-${item.data.id}`}
                mf={item.data}
                banks={banks}
                onSelect={(mf) => setSelectedItem({ kind: "mf", data: mf })}
                onEdit={(mf) => {
                  setEditingMf(mf)
                  setIsMfOpen(true)
                }}
                onDelete={(mf) => setDeleteTarget({ kind: "mf", item: mf })}
              />
            ) : (
              <RdCard
                key={`rd-${item.data.id}`}
                rd={item.data}
                banks={banks}
                onSelect={(rd) => setSelectedItem({ kind: "rd", data: rd })}
                onEdit={(rd) => {
                  setEditingRd(rd)
                  setIsRdOpen(true)
                }}
                onDelete={(rd) => setDeleteTarget({ kind: "rd", item: rd })}
              />
            )
          )}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 md:hidden">
        <p className="text-sm whitespace-nowrap text-muted-foreground">
          <span className="font-medium text-foreground tabular-nums">
            {visibleItems.length}
          </span>{" "}
          {countLabel}
        </p>
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      <SipDetailsDialog
        item={selectedItem}
        banks={banks}
        onOpenChange={(open) => {
          if (!open) setSelectedItem(null)
        }}
        onEditRd={(rd) => {
          setEditingRd(rd)
          setIsRdOpen(true)
        }}
        onDeleteRd={(rd) => setDeleteTarget({ kind: "rd", item: rd })}
        onEditMf={(mf) => {
          setEditingMf(mf)
          setIsMfOpen(true)
        }}
        onDeleteMf={(mf) => setDeleteTarget({ kind: "mf", item: mf })}
      />

      <ExportDialog
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        title="Export SIPs & RDs"
        dateFieldLabel="start date"
        rows={exportRows}
        columns={exportColumns}
        sheetName={
          exportScope === "rd"
            ? "Recurring Deposits"
            : exportScope === "mf"
              ? "Mutual Funds"
              : "SIPs & RDs"
        }
        fileNamePrefix={
          exportScope === "rd"
            ? "recurring-deposits"
            : exportScope === "mf"
              ? "mutual-funds"
              : "sips-and-rds"
        }
        getDate={getSipStartDate}
        itemLabel={["investment", "investments"]}
        scopeLabel="Include"
        scopeOptions={EXPORT_SCOPE_OPTIONS}
        scopeValue={exportScope}
        onScopeChange={(value) => setExportScope(value as SipExportScope)}
      />

      <RdFormDialog
        open={isRdOpen}
        onOpenChange={(open) => {
          setIsRdOpen(open)
          if (!open) setEditingRd(null)
        }}
        uid={uid}
        rd={editingRd}
        onSaved={handleRdSaved}
      />

      <MfFormDialog
        open={isMfOpen}
        onOpenChange={(open) => {
          setIsMfOpen(open)
          if (!open) setEditingMf(null)
        }}
        uid={uid}
        mf={editingMf}
        onSaved={handleMfSaved}
      />

      <DeleteSipDialog
        target={deleteTarget}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        onDeleted={(kind) => {
          if (kind === "rd") handleRdSaved()
          else handleMfSaved()
        }}
      />
    </div>
  )
}
