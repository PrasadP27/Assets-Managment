"use client"

import { useCallback, useMemo, useState } from "react"
import { toast } from "sonner"
import { useAuthStore } from "@/features/auth/store"
import { useBanks } from "@/features/directory/hooks"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { fetchMutualFunds, fetchRds, incrementRdPaid } from "../service"
import type { MutualFund, RdRecord, SipsTab } from "../types"
import { filterMfs, filterRds } from "../utils"
import { DeleteSipDialog, type DeleteSipTarget } from "./delete-sip-dialog"
import { MfCard } from "./mf-card"
import { MfFormDialog } from "./mf-form-dialog"
import { MfHistoryDialog } from "./mf-history-dialog"
import { MfTransactionDialog } from "./mf-transaction-dialog"
import { RdCard } from "./rd-card"
import { RdFormDialog } from "./rd-form-dialog"
import { SipsToolbar } from "./sips-toolbar"

/** Card-based SIPs view combining Recurring Deposits and Mutual Funds. */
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

  const [tab, setTab] = useState<SipsTab>("all")
  const [search, setSearch] = useState("")
  const [isRdOpen, setIsRdOpen] = useState(false)
  const [editingRd, setEditingRd] = useState<RdRecord | null>(null)
  const [incrementingId, setIncrementingId] = useState<string | null>(null)
  const [isMfOpen, setIsMfOpen] = useState(false)
  const [editingMf, setEditingMf] = useState<MutualFund | null>(null)
  const [txTarget, setTxTarget] = useState<MutualFund | null>(null)
  const [historyTarget, setHistoryTarget] = useState<MutualFund | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteSipTarget | null>(null)

  const rdList = useMemo(() => rdQuery.data ?? [], [rdQuery.data])
  const mfList = useMemo(() => mfQuery.data ?? [], [mfQuery.data])
  const visibleRds = useMemo(
    () => (tab === "mf" ? [] : filterRds(rdList, search)),
    [tab, rdList, search]
  )
  const visibleMfs = useMemo(
    () => (tab === "rd" ? [] : filterMfs(mfList, search)),
    [tab, mfList, search]
  )

  const refreshAll = useCallback(() => {
    void revalidate(rdKey)
    void revalidate(mfKey)
  }, [revalidate, rdKey, mfKey])

  const handleRdSaved = useCallback(() => void revalidate(rdKey), [revalidate, rdKey])
  const handleMfSaved = useCallback(() => void revalidate(mfKey), [revalidate, mfKey])
  const handleTxSaved = useCallback(
    (mfId: string) => {
      void revalidate(mfKey)
      void revalidate(["mf_transactions", uid, mfId] as const)
    },
    [revalidate, mfKey, uid]
  )

  const handleIncrementPaid = useCallback(
    async (rd: RdRecord) => {
      setIncrementingId(rd.id)
      try {
        await incrementRdPaid(uid, rd)
        toast.success("Marked 1 instalment paid")
        void revalidate(rdKey)
      } catch {
        toast.error("Could not update RD. Please try again")
      } finally {
        setIncrementingId(null)
      }
    },
    [uid, revalidate, rdKey]
  )

  const isLoading = rdQuery.isLoading || mfQuery.isLoading
  const isError = rdQuery.isError || mfQuery.isError
  const isRefreshing =
    (rdQuery.isFetching && !rdQuery.isLoading) ||
    (mfQuery.isFetching && !mfQuery.isLoading)
  const hasAny = rdList.length > 0 || mfList.length > 0
  const hasVisible = visibleRds.length > 0 || visibleMfs.length > 0

  return (
    <div className="flex flex-col gap-5">
      <SipsToolbar
        tab={tab}
        onTabChange={setTab}
        rdCount={rdList.length}
        mfCount={mfList.length}
        search={search}
        onSearchChange={setSearch}
        onRefresh={refreshAll}
        isRefreshing={isRefreshing}
        onAddRd={() => {
          setEditingRd(null)
          setIsRdOpen(true)
        }}
        onAddMf={() => {
          setEditingMf(null)
          setIsMfOpen(true)
        }}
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
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-56 rounded-3xl bg-card" />
          ))}
        </div>
      ) : null}

      {!isError && !isLoading && !hasVisible ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">
            {hasAny
              ? "No investments match your search or filter"
              : "No RDs or mutual funds yet. Use Add to start tracking"}
          </p>
        </div>
      ) : null}

      {!isError && !isLoading && hasVisible ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleMfs.map((mf) => (
            <MfCard
              key={mf.id}
              mf={mf}
              onLogTx={setTxTarget}
              onViewHistory={setHistoryTarget}
              onEdit={(item) => {
                setEditingMf(item)
                setIsMfOpen(true)
              }}
              onDelete={(item) => setDeleteTarget({ kind: "mf", item })}
            />
          ))}
          {visibleRds.map((rd) => (
            <RdCard
              key={rd.id}
              rd={rd}
              banks={banks}
              isIncrementing={incrementingId === rd.id}
              onIncrementPaid={(item) => void handleIncrementPaid(item)}
              onEdit={(item) => {
                setEditingRd(item)
                setIsRdOpen(true)
              }}
              onDelete={(item) => setDeleteTarget({ kind: "rd", item })}
            />
          ))}
        </div>
      ) : null}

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

      <MfTransactionDialog
        mf={txTarget}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setTxTarget(null)
        }}
        onSaved={handleTxSaved}
      />

      <MfHistoryDialog
        mf={historyTarget}
        uid={uid}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null)
        }}
        onLogTx={setTxTarget}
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
