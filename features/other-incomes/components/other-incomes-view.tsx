"use client"

import Link from "next/link"
import { useCallback, useMemo, useState } from "react"
import { PlusIcon, RefreshCwIcon, SearchIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/features/auth/store"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"
import { fetchOtherIncomes } from "../service"
import type { OtherIncomeAsset } from "../types"
import { filterIncomeAssets } from "../utils"
import { DeleteIncomeDialog } from "./delete-income-dialog"
import { IncomeCard } from "./income-card"
import { LogIncomeDialog } from "./log-income-dialog"

/** Card-based Other Incomes list linking to dedicated add, edit, and history pages. */
export function OtherIncomesView() {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const revalidate = useRevalidate()
  const queryKey = useMemo(() => ["other_incomes", uid] as const, [uid])

  const { data = [], isLoading, isFetching, isError } = useCachedQuery(
    queryKey,
    () => fetchOtherIncomes(uid),
    { enabled: Boolean(uid) }
  )

  const [search, setSearch] = useState("")
  const [logAssetId, setLogAssetId] = useState<string | null>(null)
  const [deleteAsset, setDeleteAsset] = useState<OtherIncomeAsset | null>(null)

  const logAsset = useMemo(
    () => data.find((item) => item.id === logAssetId) ?? null,
    [data, logAssetId]
  )
  const visibleAssets = useMemo(
    () => filterIncomeAssets(data, search),
    [data, search]
  )

  const handleSaved = useCallback(() => {
    void revalidate(queryKey)
  }, [revalidate, queryKey])

  const handleEntryChanged = useCallback(
    (assetId: string) => {
      void revalidate(queryKey)
      void revalidate(["other_income_detail", uid, assetId] as const)
      void revalidate(["income_entries", uid, assetId] as const)
    },
    [revalidate, queryKey, uid]
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
            aria-label="Search income assets"
            className="h-11 bg-card pl-10 text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label="Refresh other incomes"
            onClick={handleSaved}
            className="size-11 rounded-2xl bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <RefreshCwIcon
              className={cn(
                "size-4",
                isFetching && !isLoading && "animate-spin"
              )}
              strokeWidth={1.75}
            />
          </Button>

          <Button
            asChild
            className="h-11 gap-2 rounded-2xl bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
          >
            <Link href="/other-incomes/new">
              <PlusIcon className="size-4" strokeWidth={2} />
              <span>Add asset</span>
            </Link>
          </Button>
        </div>
      </div>

      {isError ? (
        <div className="rounded-3xl bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Could not load other incomes. Please try again
          </p>
        </div>
      ) : null}

      {!isError && isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-52 rounded-3xl bg-card" />
          ))}
        </div>
      ) : null}

      {!isError && !isLoading && visibleAssets.length === 0 ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">
            {data.length > 0
              ? "No income assets match your search"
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
              onLogIncome={(item) => setLogAssetId(item.id)}
              onDelete={setDeleteAsset}
            />
          ))}
        </div>
      ) : null}

      <LogIncomeDialog
        asset={logAsset}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setLogAssetId(null)
        }}
        onSaved={handleEntryChanged}
      />

      <DeleteIncomeDialog
        asset={deleteAsset}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setDeleteAsset(null)
        }}
        onDeleted={handleSaved}
      />
    </div>
  )
}
