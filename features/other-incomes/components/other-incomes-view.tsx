"use client";

import { RefreshButton } from "@/components/refresh-button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/auth/store";
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks";
import { PlusIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { fetchOtherIncomes } from "../service";
import type { OtherIncomeAsset } from "../types";
import {
  EMPTY_INCOME_FILTERS,
  countActiveIncomeFilters,
  filterIncomeAssets,
  type IncomeFilters,
} from "../utils";
import { DeleteIncomeDialog } from "./delete-income-dialog";
import { IncomeCard } from "./income-card";
import { IncomeFilterMenu } from "./income-filters";

/** Card-based Other Incomes list linking to dedicated add, edit, and detail pages. */
export function OtherIncomesView() {
  const uid = useAuthStore((state) => state.user?.uid ?? "");
  const revalidate = useRevalidate();
  const queryKey = useMemo(() => ["other_incomes", uid] as const, [uid]);

  const {
    data = [],
    isLoading,
    isFetching,
    isError,
  } = useCachedQuery(queryKey, () => fetchOtherIncomes(uid), {
    enabled: Boolean(uid),
  });

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<IncomeFilters>(EMPTY_INCOME_FILTERS);
  const [deleteAsset, setDeleteAsset] = useState<OtherIncomeAsset | null>(null);

  const visibleAssets = useMemo(
    () => filterIncomeAssets(data, search, filters),
    [data, search, filters],
  );
  const hasFilters =
    Boolean(search.trim()) || countActiveIncomeFilters(filters) > 0;

  const handleSaved = useCallback(() => {
    void revalidate(queryKey);
  }, [revalidate, queryKey]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:gap-6">
        <div className="flex items-center justify-between gap-2 md:gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
            <div className="relative min-w-0 flex-1 sm:max-w-xs">
              <SearchIcon
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                strokeWidth={1.75}
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                aria-label="Search income assets"
                className="bg-card h-11 pl-10 text-sm"
              />
            </div>
            <p className="text-muted-foreground hidden shrink-0 text-sm whitespace-nowrap md:block">
              <span className="text-foreground font-medium tabular-nums">
                {visibleAssets.length}
              </span>{" "}
              {visibleAssets.length === 1 ? "asset" : "assets"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <RefreshButton
              onClick={handleSaved}
              isRefreshing={isFetching && !isLoading}
              ariaLabel="Refresh other incomes"
            />
            <Link
              href="/other-incomes/new"
              className="bg-foreground font-display text-background focus-visible:outline-primary inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.97] md:h-11 md:gap-2 md:rounded-2xl md:px-4"
            >
              <PlusIcon className="size-4 shrink-0" strokeWidth={2} />
              <span className="translate-y-[0.06em] leading-none">
                Add asset
              </span>
            </Link>
          </div>
        </div>

        <IncomeFilterMenu filters={filters} onChange={setFilters} />
      </div>

      {isError ? (
        <div className="bg-card rounded-3xl p-10 text-center">
          <p className="text-foreground text-sm font-medium">
            Could not load other incomes. Please try again
          </p>
        </div>
      ) : null}

      {!isError && isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="bg-card h-44 rounded-3xl" />
          ))}
        </div>
      ) : null}

      {!isError && !isLoading && visibleAssets.length === 0 ? (
        <div className="bg-card rounded-3xl p-12 text-center">
          <p className="subtext">
            {data.length > 0 && hasFilters
              ? "No income assets match your filters"
              : "No income assets yet. Add a property, shop, or land to start tracking"}
          </p>
        </div>
      ) : null}

      {!isError && !isLoading && visibleAssets.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleAssets.map((asset) => (
            <IncomeCard
              key={asset.id}
              asset={asset}
              onDelete={setDeleteAsset}
            />
          ))}
        </div>
      ) : null}

      <DeleteIncomeDialog
        asset={deleteAsset}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setDeleteAsset(null);
        }}
        onDeleted={handleSaved}
      />
    </div>
  );
}
