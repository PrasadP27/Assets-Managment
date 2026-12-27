"use client"

import { useMemo } from "react"
import { PlusIcon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDecimal, formatInr, formatIsoDate } from "@/lib/format"
import { useCachedQuery } from "@/lib/query/hooks"
import { MF_TX_TYPE_LABELS } from "../schemas"
import { fetchMfTransactions } from "../service"
import type { MutualFund } from "../types"

interface MfHistoryDialogProps {
  mf: MutualFund | null
  uid: string
  onOpenChange: (open: boolean) => void
  onLogTx: (mf: MutualFund) => void
}

/** Dialog that lazily fetches and displays a Mutual Fund's transaction history. */
export function MfHistoryDialog({
  mf,
  uid,
  onOpenChange,
  onLogTx,
}: MfHistoryDialogProps) {
  const mfId = mf?.id ?? ""
  const queryKey = useMemo(
    () => ["mf_transactions", uid, mfId] as const,
    [uid, mfId]
  )

  const { data = [], isLoading, isError } = useCachedQuery(
    queryKey,
    () => fetchMfTransactions(uid, mfId),
    { enabled: Boolean(uid && mfId) }
  )

  return (
    <Dialog open={Boolean(mf)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Transaction history</DialogTitle>
          <DialogDescription>
            {mf ? mf.fundName : "Recorded purchases and redemptions"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-16 rounded-2xl bg-muted/60" />
            ))
          ) : null}

          {isError ? (
            <p className="subtext py-8 text-center">
              Could not load transactions. Please try again
            </p>
          ) : null}

          {!isLoading && !isError && data.length === 0 ? (
            <p className="subtext py-8 text-center">
              No transactions logged yet
            </p>
          ) : null}

          {!isLoading && !isError
            ? data.map((tx) => {
                const isRedemption = tx.type === "redemption"
                return (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-3 rounded-2xl bg-muted/50 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={isRedemption ? "danger" : "success"}>
                          {MF_TX_TYPE_LABELS[tx.type]}
                        </StatusPill>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatIsoDate(tx.date)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        {formatDecimal(tx.units)} units @ {formatInr(tx.nav, true)}
                        {tx.reference ? ` · ${tx.reference}` : ""}
                      </p>
                      {tx.notes ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {tx.notes}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 font-display text-sm font-medium text-foreground tabular-nums">
                      {isRedemption ? "-" : "+"}
                      {formatInr(tx.amount, true)}
                    </p>
                  </div>
                )
              })
            : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {mf ? (
            <Button
              type="button"
              className="bg-foreground text-background hover:bg-foreground/90"
              onClick={() => {
                onOpenChange(false)
                onLogTx(mf)
              }}
            >
              <PlusIcon className="size-4" strokeWidth={2} />
              Log transaction
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
