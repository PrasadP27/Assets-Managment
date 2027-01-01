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
import { useBrokers } from "@/features/directory/hooks";
import { resolveBrokerName } from "@/features/directory/utils";
import type { ExcelColumn } from "@/lib/export-excel";
import { buildQuoteKey, type StockQuoteRequest } from "@/lib/market-data/types";
import { usePrivacyStore } from "@/lib/privacy-store";
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { createShareColumns, ShareMobileCard } from "../columns";
import { fetchShareQuotes, fetchShares } from "../service";
import type {
  ShareHolding,
  SharePnlFilter,
  SharePricesResponse,
} from "../types";
import {
  filterAndSortShares,
  getShareTotals,
  mergeSharePrices,
} from "../utils";
import { DeleteShareDialog } from "./delete-share-dialog";
import { ShareFormDialog } from "./share-form-dialog";

const PAGE_SIZE = 5;
const PRICE_GC_TIME_MS = 30 * 60_000;
const UPDATED_TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const PNL_FILTERS: { value: SharePnlFilter; label: string }[] = [
  { value: "profit", label: "Profit" },
  { value: "loss", label: "Loss" },
];
const SORT_OPTIONS: SortOption[] = [
  { value: "default", label: "Default" },
  { value: "current_desc", label: "Highest current value" },
  { value: "pnl_desc", label: "Highest profit" },
  { value: "pnl_asc", label: "Highest loss" },
];
const SHARE_EXPORT_COLUMNS: ExcelColumn<ShareHolding>[] = [
  {
    header: "Script Name",
    key: "scriptName",
    width: 24,
    value: (s) => s.scriptName,
  },
  { header: "Exchange", key: "exchange", width: 12, value: (s) => s.exchange },
  {
    header: "Broker",
    key: "brokerName",
    width: 18,
    value: (s) => s.brokerName,
  },
  {
    header: "Qty",
    key: "qty",
    width: 10,
    numFmt: "#,##0",
    value: (s) => s.qty,
  },
  {
    header: "Avg Price (INR)",
    key: "avgPrice",
    width: 16,
    numFmt: "#,##0.00",
    value: (s) => Number(getShareTotals(s).avgPrice.toFixed(2)),
  },
  {
    header: "Avg Value (INR)",
    key: "avgValue",
    width: 18,
    numFmt: "#,##0.00",
    value: (s) => Number(getShareTotals(s).avgValue.toFixed(2)),
  },
  {
    header: "Current Price (INR)",
    key: "currentPrice",
    width: 18,
    numFmt: "#,##0.00",
    value: (s) => {
      const v = getShareTotals(s).effectiveCurrentPrice;
      return v !== null ? Number(v.toFixed(2)) : null;
    },
  },
  {
    header: "Current Value (INR)",
    key: "currentValue",
    width: 18,
    numFmt: "#,##0.00",
    value: (s) => {
      const v = getShareTotals(s).currentValue;
      return v !== null ? Number(v.toFixed(2)) : null;
    },
  },
  {
    header: "P&L (INR)",
    key: "pnl",
    width: 16,
    numFmt: "#,##0.00",
    value: (s) => {
      const v = getShareTotals(s).pnl;
      return v !== null ? Number(v.toFixed(2)) : null;
    },
  },
  {
    header: "P&L (%)",
    key: "pnlPercent",
    width: 12,
    numFmt: "0.00",
    value: (s) => {
      const v = getShareTotals(s).pnlPercent;
      return v !== null ? Number(v.toFixed(2)) : null;
    },
  },
];

const getShareDate = (share: ShareHolding) => share.purchaseDate;

/** Formats an ISO timestamp into a compact `Updated HH:MM` caption. */
function formatUpdatedLabel(
  isoTimestamp: string | null | undefined,
): string | undefined {
  if (!isoTimestamp) return undefined;
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return undefined;
  return `Updated ${UPDATED_TIME_FORMATTER.format(date)}`;
}

/** Shares table backed by Firestore and TanStack Query caching. */
export function SharesTable() {
  const uid = useAuthStore((state) => state.user?.uid ?? "");
  const { brokers } = useBrokers(uid);
  const queryClient = useQueryClient();
  const revalidate = useRevalidate();
  const queryKey = useMemo(() => ["shares", uid] as const, [uid]);

  const {
    data = [],
    isLoading,
    isFetching,
    isError,
  } = useCachedQuery(queryKey, () => fetchShares(uid), {
    enabled: Boolean(uid),
  });

  const quoteRequests = useMemo<StockQuoteRequest[]>(() => {
    const byKey = new Map<string, StockQuoteRequest>();
    for (const share of data) {
      const key = buildQuoteKey(share.exchange, share.scriptName, share.symbol);
      if (!byKey.has(key)) {
        byKey.set(key, {
          exchange: share.exchange,
          scriptName: share.scriptName,
          ...(share.symbol ? { symbol: share.symbol } : {}),
        });
      }
    }
    return Array.from(byKey.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, req]) => req);
  }, [data]);

  const quoteKeySig = useMemo(
    () =>
      quoteRequests
        .map((req) => buildQuoteKey(req.exchange, req.scriptName, req.symbol))
        .join("|"),
    [quoteRequests],
  );
  const priceQueryKey = useMemo(
    () => ["share-prices", uid, quoteKeySig] as const,
    [uid, quoteKeySig],
  );

  const priceQuery = useCachedQuery(
    priceQueryKey,
    () => fetchShareQuotes(quoteRequests, false),
    {
      enabled: Boolean(uid) && quoteRequests.length > 0,
      staleTime: Infinity,
      gcTime: PRICE_GC_TIME_MS,
    },
  );

  const showAmount = usePrivacyStore((state) => state.showAmounts);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<SharePnlFilter[]>([]);
  const [sort, setSort] = useState("default");
  const [page, setPage] = useState(1);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);
  const [editingShare, setEditingShare] = useState<ShareHolding | null>(null);
  const [deletingShare, setDeletingShare] = useState<ShareHolding | null>(null);

  const handleSaved = useCallback(() => {
    void revalidate(queryKey);
  }, [revalidate, queryKey]);

  const handleRefresh = useCallback(async () => {
    await revalidate(queryKey);
    if (quoteRequests.length === 0) return;
    setIsRefreshingPrices(true);
    try {
      const next = await fetchShareQuotes(quoteRequests, true);
      queryClient.setQueryData<SharePricesResponse>(priceQueryKey, (prev) =>
        mergeSharePrices(prev, next),
      );
      if (next.rateLimited) {
        toast.error("Price refresh limit reached. Please try again later");
      }
    } catch {
      toast.error("Could not refresh stock prices. Please try again");
    } finally {
      setIsRefreshingPrices(false);
    }
  }, [revalidate, queryKey, quoteRequests, queryClient, priceQueryKey]);

  const handleAdd = useCallback(() => {
    setEditingShare(null);
    setIsFormOpen(true);
  }, []);

  // Pass the raw Firestore record so ephemeral API quotes are never persisted on edit.
  const handleEdit = useCallback(
    (share: ShareHolding) => {
      const raw = data.find((item) => item.id === share.id) ?? share;
      setEditingShare(raw);
      setIsFormOpen(true);
    },
    [data],
  );

  const handleFormOpenChange = useCallback((open: boolean) => {
    setIsFormOpen(open);
    if (!open) setEditingShare(null);
  }, []);

  const handleDeleteOpenChange = useCallback((open: boolean) => {
    if (!open) setDeletingShare(null);
  }, []);

  const columns = useMemo(
    () =>
      createShareColumns({
        onEdit: handleEdit,
        onDelete: setDeletingShare,
        showAmount,
      }),
    [handleEdit, showAmount],
  );

  const displayRows = useMemo(() => {
    const quotes = priceQuery.data?.quotes;
    return data.map((share) => {
      const key = buildQuoteKey(share.exchange, share.scriptName, share.symbol);
      const quote = quotes?.[key];
      const resolvedBroker = resolveBrokerName(
        brokers,
        share.brokerId,
        share.brokerName,
      );
      return {
        ...share,
        brokerName: resolvedBroker,
        ...(quote ? { currentPrice: quote.price } : {}),
      };
    });
  }, [data, priceQuery.data, brokers]);

  const updatedLabel = useMemo(
    () => formatUpdatedLabel(priceQuery.data?.updatedAt),
    [priceQuery.data?.updatedAt],
  );

  const visibleRows = useMemo(
    () => filterAndSortShares(displayRows, search, filters, sort),
    [displayRows, search, filters, sort],
  );

  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(
    () => visibleRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [visibleRows, safePage],
  );

  const toggleFilter = (value: SharePnlFilter) => {
    setPage(1);
    setFilters((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );
  };

  const filterOptions: FilterOption[] = PNL_FILTERS.map((opt) => ({
    value: opt.value,
    label: opt.label,
    active: filters.includes(opt.value),
    onToggle: () => toggleFilter(opt.value),
  }));

  const activeChips: FilterChip[] = PNL_FILTERS.filter((opt) =>
    filters.includes(opt.value),
  ).map((opt) => ({
    id: opt.value,
    label: opt.label,
    onRemove: () => toggleFilter(opt.value),
  }));

  const emptyMessage =
    data.length === 0
      ? "No shares yet. Add one to start tracking"
      : "No shares match your filters";

  return (
    <div className="flex flex-col gap-6">
      <DataTableToolbar
        search={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        totalCount={visibleRows.length}
        itemLabel={visibleRows.length === 1 ? "script" : "scripts"}
        countMeta={updatedLabel}
        sortOptions={SORT_OPTIONS}
        sortValue={sort}
        onSortChange={(value) => {
          setSort(value);
          setPage(1);
        }}
        filterOptions={filterOptions}
        activeChips={activeChips}
        onClearFilters={() => {
          setFilters([]);
          setSort("default");
          setPage(1);
        }}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
        onRefresh={handleRefresh}
        isRefreshing={(isFetching && !isLoading) || isRefreshingPrices}
        onExport={() => setIsExportOpen(true)}
        primaryActionLabel="Add script"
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
        errorMessage={
          isError ? "Could not load shares. Please try again" : null
        }
      />

      <div className="flex items-center justify-between gap-3 md:hidden">
        <p className="text-muted-foreground text-sm whitespace-nowrap">
          <span className="text-foreground font-medium tabular-nums">
            {visibleRows.length}
          </span>{" "}
          {visibleRows.length === 1 ? "script" : "scripts"}
          {updatedLabel ? (
            <span className="tabular-nums"> · {updatedLabel}</span>
          ) : null}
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
        itemLabel={["script", "scripts"]}
      />

      <DeleteShareDialog
        share={deletingShare}
        uid={uid}
        onOpenChange={handleDeleteOpenChange}
        onDeleted={handleSaved}
      />
    </div>
  );
}
