"use client"

import Link from "next/link"
import { useCallback, useMemo } from "react"
import { ChevronLeft, PencilIcon, RefreshCwIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/features/auth/store"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"
import { fetchOtherIncomeById } from "../service"
import { AssetDetailsPanel } from "./asset-details-panel"

/** Dedicated details screen showing all captured fields for an income asset. */
export function IncomeDetailView({ assetId }: { assetId: string }) {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const revalidate = useRevalidate()
  const assetKey = useMemo(
    () => ["other_income_detail", uid, assetId] as const,
    [uid, assetId]
  )
  const listKey = useMemo(() => ["other_incomes", uid] as const, [uid])

  const assetQuery = useCachedQuery(
    assetKey,
    () => fetchOtherIncomeById(uid, assetId),
    { enabled: Boolean(uid && assetId) }
  )

  const refreshAll = useCallback(() => {
    void revalidate(assetKey)
    void revalidate(listKey)
  }, [revalidate, assetKey, listKey])

  const asset = assetQuery.data ?? null
  const isRefreshing = assetQuery.isFetching && !assetQuery.isLoading

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/other-incomes"
          className="inline-flex h-10 w-fit shrink-0 items-center gap-1.5 rounded-2xl bg-card px-3.5 font-display text-sm font-medium whitespace-nowrap text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ChevronLeft className="size-4 shrink-0" strokeWidth={1.75} />
          <span className="translate-y-[0.06em] leading-none">Back</span>
        </Link>

        {asset ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="Refresh details"
              onClick={refreshAll}
              className="size-10 rounded-2xl bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RefreshCwIcon
                className={cn("size-4", isRefreshing && "animate-spin")}
                strokeWidth={1.75}
              />
            </Button>
            <Link
              href={`/other-incomes/${asset.id}/edit`}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl bg-card px-4 font-display text-sm font-medium whitespace-nowrap text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <PencilIcon className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="translate-y-[0.06em] leading-none">
                Edit asset
              </span>
            </Link>
          </div>
        ) : null}
      </div>

      {assetQuery.isLoading ? (
        <div className="h-56 rounded-3xl bg-card" />
      ) : null}

      {!assetQuery.isLoading && !asset ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">Asset not found or removed</p>
        </div>
      ) : null}

      {asset ? <AssetDetailsPanel asset={asset} /> : null}
    </div>
  )
}
