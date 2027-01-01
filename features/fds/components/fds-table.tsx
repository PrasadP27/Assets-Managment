"use client";

import { DataTable } from "@/components/data-table/data-table";
import {
  DataTableToolbar,
  TablePagination,
} from "@/components/data-table/data-table-toolbar";
import type {
  FilterChip,
  FilterOption,
  SortOption,
} from "@/components/data-table/types";
import { ExportDialog } from "@/components/export-dialog";
import { useAuthStore } from "@/features/auth/store";
import { useBanks, useMembers } from "@/features/directory/hooks";
import {
  resolveBankName,
  resolveMemberNames,
} from "@/features/directory/utils";
import type { ExcelColumn } from "@/lib/export-excel";
import { usePrivacyStore } from "@/lib/privacy-store";
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks";
import { useCallback, useMemo, useState } from "react";
import { createFdColumns, FD_STATUS_META, FdMobileCard } from "../columns";
import {
  COMPOUNDING_OPTIONS,
  FD_HOLDER_LABELS,
  PAYOUT_OPTIONS,
} from "../schemas";
import { fetchFds } from "../service";
import type { FdStatus, FixedDeposit } from "../types";
import { filterAndSortFds, getFdStatus } from "../utils";
import { DeleteFdDialog } from "./delete-fd-dialog";
import { FdDetailsDialog } from "./fd-details-dialog";
import { FdFormDialog } from "./fd-form-dialog";

const PAGE_SIZE = 5;
const ALL_STATUSES: FdStatus[] = ["active", "maturing", "matured"];
const SORT_OPTIONS: SortOption[] = [
  { value: "default", label: "Default" },
  { value: "principal_desc", label: "Highest principal" },
  { value: "rate_desc", label: "Highest rate" },
  { value: "maturity_asc", label: "Maturity soonest" },
];
const FD_EXPORT_COLUMNS_BASE: ExcelColumn<FixedDeposit>[] = [
  {
    header: "FD Number",
    key: "fdNumber",
    width: 18,
    value: (fd) => fd.fdNumber,
  },
  { header: "FD Name", key: "name", width: 24, value: (fd) => fd.name },
  {
    header: "Interest in bank",
    key: "bank",
    width: 20,
    value: (fd) => fd.bank ?? "",
  },
  {
    header: "Holder",
    key: "holder",
    width: 14,
    value: (fd) => FD_HOLDER_LABELS[fd.holder],
  },
  {
    header: "Principal (INR)",
    key: "principal",
    width: 18,
    numFmt: "#,##0",
    value: (fd) => fd.principal,
  },
  {
    header: "Interest Rate (%)",
    key: "rate",
    width: 16,
    numFmt: "0.00",
    value: (fd) => fd.interestRate,
  },
  {
    header: "Investment Date",
    key: "investmentDate",
    width: 16,
    value: (fd) => fd.investmentDate,
  },
  {
    header: "Maturity Date",
    key: "maturityDate",
    width: 16,
    value: (fd) => fd.maturityDate,
  },
  {
    header: "Interest",
    key: "interest",
    width: 14,
    value: (fd) => {
      const opts =
        fd.fdType === "cumulative" ? COMPOUNDING_OPTIONS : PAYOUT_OPTIONS;
      const val =
        fd.fdType === "cumulative"
          ? fd.compoundingFrequency
          : fd.interestPayoutFrequency;
      return opts.find((opt) => opt.value === val)?.label ?? "";
    },
  },
  {
    header: "Auto renew",
    key: "autoRenewal",
    width: 12,
    value: (fd) => (fd.autoRenewal ? "On" : "Off"),
  },
  {
    header: "Status",
    key: "status",
    width: 14,
    value: (fd) => FD_STATUS_META[getFdStatus(fd.maturityDate)].label,
  },
];

const getFdDate = (fd: FixedDeposit) => fd.investmentDate;

/** Highlights maturing (<60 days) rows in light yellow and matured rows in light red. */
const getFdRowClassName = (fd: FixedDeposit): string | undefined => {
  const status = getFdStatus(fd.maturityDate);
  if (status === "matured") {
    return "bg-tertiary/10 hover:bg-tertiary/16 dark:bg-tertiary/6 dark:hover:bg-tertiary/10";
  }
  if (status === "maturing") {
    return "bg-comp-2/18 hover:bg-comp-2/28 dark:bg-comp-2/6 dark:hover:bg-comp-2/10";
  }
  return undefined;
};

/** Fixed Deposits table backed by Firestore and TanStack Query caching. */
export function FdsTable() {
  const uid = useAuthStore((state) => state.user?.uid ?? "");
  const revalidate = useRevalidate();
  const queryKey = useMemo(() => ["fds", uid] as const, [uid]);

  const {
    data = [],
    isLoading,
    isFetching,
    isError,
  } = useCachedQuery(queryKey, () => fetchFds(uid), { enabled: Boolean(uid) });

  const { banks } = useBanks(uid);
  const { members } = useMembers(uid);
  const showAmount = usePrivacyStore((state) => state.showAmounts);
  const [search, setSearch] = useState("");
  const [statuses, setStatuses] = useState<FdStatus[]>([]);
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(1);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedFd, setSelectedFd] = useState<FixedDeposit | null>(null);
  const [editingFd, setEditingFd] = useState<FixedDeposit | null>(null);
  const [deletingFd, setDeletingFd] = useState<FixedDeposit | null>(null);

  const handleSaved = useCallback(() => {
    void revalidate(queryKey);
  }, [revalidate, queryKey]);

  const handleAdd = useCallback(() => {
    setEditingFd(null);
    setIsFormOpen(true);
  }, []);

  const handleEdit = useCallback((fd: FixedDeposit) => {
    setEditingFd(fd);
    setIsFormOpen(true);
  }, []);

  const handleFormOpenChange = useCallback((open: boolean) => {
    setIsFormOpen(open);
    if (!open) setEditingFd(null);
  }, []);

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setDeletingFd(null);
  }, []);

  const handleDetailsOpenChange = useCallback((open: boolean) => {
    if (!open) setSelectedFd(null);
  }, []);

  const columns = useMemo(
    () =>
      createFdColumns({
        onEdit: handleEdit,
        onDelete: setDeletingFd,
        showAmount,
        banks,
        members,
      }),
    [handleEdit, showAmount, banks, members],
  );

  const exportColumns = useMemo(
    () => [
      ...FD_EXPORT_COLUMNS_BASE.map((col) =>
        col.key === "bank"
          ? {
              ...col,
              value: (fd: FixedDeposit) =>
                resolveBankName(banks, fd.bankId, fd.bank),
            }
          : col,
      ),
      {
        header: "Members",
        key: "members",
        width: 24,
        value: (fd: FixedDeposit) =>
          resolveMemberNames(members, fd.memberIds, fd.memberNames).join(", "),
      },
    ],
    [banks, members],
  );

  const visibleRows = useMemo(
    () => filterAndSortFds(data, search, statuses, sort),
    [data, search, statuses, sort],
  );

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => visibleRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleRows, safePage],
  );

  const toggleStatus = (status: FdStatus) => {
    setPage(1);
    setStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((item) => item !== status)
        : [...prev, status],
    );
  };

  const filterOptions: FilterOption[] = ALL_STATUSES.map((status) => ({
    value: status,
    label: FD_STATUS_META[status].label,
    active: statuses.includes(status),
    onToggle: () => toggleStatus(status),
  }));

  const activeChips: FilterChip[] = statuses.map((status) => ({
    id: status,
    label: FD_STATUS_META[status].label,
    onRemove: () => toggleStatus(status),
  }));

  const emptyMessage =
    data.length === 0
      ? "No fixed deposits yet. Add one to start tracking"
      : "No fixed deposits match your filters";

  return (
    <div className="flex flex-col gap-6">
      <DataTableToolbar
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        totalCount={visibleRows.length}
        itemLabel={visibleRows.length === 1 ? "deposit" : "deposits"}
        sortOptions={SORT_OPTIONS}
        sortValue={sort}
        onSortChange={(value) => {
          setSort(value);
          setPage(1);
        }}
        filterOptions={filterOptions}
        activeChips={activeChips}
        onClearFilters={() => {
          setStatuses([]);
          setSort("default");
          setPage(1);
        }}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onRefresh={handleSaved}
        isRefreshing={isFetching && !isLoading}
        onExport={() => setIsExportOpen(true)}
        primaryActionLabel="Add FD"
        onPrimaryAction={handleAdd}
      />

      <DataTable
        rows={paginatedRows}
        columns={columns}
        getRowId={(fd) => fd.id}
        onRowClick={setSelectedFd}
        getRowClassName={getFdRowClassName}
        renderMobileCard={(fd) => (
          <FdMobileCard
            fd={fd}
            onEdit={handleEdit}
            onDelete={setDeletingFd}
            showAmount={showAmount}
            banks={banks}
            members={members}
          />
        )}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        errorMessage={
          isError ? "Could not load fixed deposits. Please try again" : null
        }
      />

      <div className="flex items-center justify-between gap-3 md:hidden">
        <p className="text-muted-foreground text-sm whitespace-nowrap">
          <span className="text-foreground font-medium tabular-nums">
            {visibleRows.length}
          </span>{" "}
          {visibleRows.length === 1 ? "deposit" : "deposits"}
        </p>
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </div>

      <FdDetailsDialog
        fd={selectedFd}
        banks={banks}
        members={members}
        onOpenChange={handleDetailsOpenChange}
        onEdit={handleEdit}
        onDelete={setDeletingFd}
      />

      <FdFormDialog
        open={isFormOpen}
        onOpenChange={handleFormOpenChange}
        uid={uid}
        fd={editingFd}
        onSaved={handleSaved}
      />

      <ExportDialog
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        title="Export fixed deposits"
        dateFieldLabel="investment date"
        rows={visibleRows}
        columns={exportColumns}
        sheetName="Fixed Deposits"
        fileNamePrefix="fixed-deposits"
        getDate={getFdDate}
        itemLabel={["deposit", "deposits"]}
      />

      <DeleteFdDialog
        fd={deletingFd}
        uid={uid}
        onOpenChange={handleDeleteOpenChange}
        onDeleted={handleSaved}
      />
    </div>
  );
}
