"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/features/auth/store";
import { useCachedQuery } from "@/lib/query/hooks";
import { ChevronLeft, PencilIcon } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { fetchOtherIncomeById } from "../service";
import { AssetDetailsPanel } from "./asset-details-panel";

/** Dedicated details screen showing all captured fields for an income asset. */
export function IncomeDetailView({ assetId }: { assetId: string }) {
  const uid = useAuthStore((state) => state.user?.uid ?? "");
  const assetKey = useMemo(
    () => ["other_income_detail", uid, assetId] as const,
    [uid, assetId],
  );

  const assetQuery = useCachedQuery(
    assetKey,
    () => fetchOtherIncomeById(uid, assetId),
    { enabled: Boolean(uid && assetId) },
  );

  const asset = assetQuery.data ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/other-incomes"
          className="bg-card font-display text-foreground hover:bg-muted focus-visible:outline-primary inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="translate-y-[0.06em] leading-none">Back</span>
        </Link>

        {asset ? (
          <Link
            href={`/other-incomes/${asset.id}/edit`}
            className="bg-card font-display text-foreground hover:bg-muted focus-visible:outline-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <PencilIcon className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="translate-y-[0.06em] leading-none">
              Edit asset
            </span>
          </Link>
        ) : null}
      </div>

      {assetQuery.isLoading ? (
        <Skeleton className="bg-card h-56 rounded-3xl" />
      ) : null}

      {!assetQuery.isLoading && !asset ? (
        <div className="bg-card rounded-3xl p-12 text-center">
          <p className="subtext">Asset not found or removed</p>
        </div>
      ) : null}

      {asset ? <AssetDetailsPanel asset={asset} /> : null}
    </div>
  );
}
