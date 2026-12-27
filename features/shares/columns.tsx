import { MoreHorizontalIcon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import type { DataTableColumn } from "@/components/data-table/types"
import type { ShareHolding } from "./types"

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

const PRICE_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
})

/** Computes total invested value, current value, and profit/loss for a share row. */
export function getShareTotals(share: ShareHolding) {
  const avgValue = share.qty * share.avgPrice
  const currentValue = share.qty * share.currentPrice
  const pnl = currentValue - avgValue
  const pnlPercent = avgValue > 0 ? (pnl / avgValue) * 100 : 0
  return { avgValue, currentValue, pnl, pnlPercent }
}

/** Formats signed P&L amount with percentage delta. */
function formatPnl(pnl: number, pnlPercent: number): string {
  const sign = pnl >= 0 ? "+" : "-"
  return `${sign}${CURRENCY_FORMATTER.format(Math.abs(pnl))} (${sign}${Math.abs(pnlPercent).toFixed(1)}%)`
}

/** Column definitions for the desktop Shares holdings table. */
export const SHARE_COLUMNS: DataTableColumn<ShareHolding>[] = [
  {
    id: "scriptName",
    header: "Scrip name",
    cell: (share) => (
      <div className="flex flex-col">
        <span className="font-medium text-foreground">{share.scriptName}</span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {share.symbol} · {share.exchange}
        </span>
      </div>
    ),
  },
  {
    id: "qty",
    header: "Qty",
    align: "right",
    cell: (share) => (
      <span className="font-medium text-foreground tabular-nums">
        {share.qty}
      </span>
    ),
  },
  {
    id: "avgValue",
    header: "Avg value",
    align: "right",
    cell: (share) => {
      const { avgValue } = getShareTotals(share)
      return (
        <div className="flex flex-col items-end">
          <span className="font-medium text-foreground tabular-nums">
            {CURRENCY_FORMATTER.format(avgValue)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {PRICE_FORMATTER.format(share.avgPrice)} / share
          </span>
        </div>
      )
    },
  },
  {
    id: "currentValue",
    header: "Current value",
    align: "right",
    cell: (share) => {
      const { currentValue } = getShareTotals(share)
      return (
        <div className="flex flex-col items-end">
          <span className="font-medium text-foreground tabular-nums">
            {CURRENCY_FORMATTER.format(currentValue)}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {PRICE_FORMATTER.format(share.currentPrice)} / share
          </span>
        </div>
      )
    },
  },
  {
    id: "pnl",
    header: "Profit / loss",
    align: "right",
    cell: (share) => {
      const { pnl, pnlPercent } = getShareTotals(share)
      return (
        <StatusPill
          tone={pnl >= 0 ? "success" : "danger"}
          className="font-display tabular-nums"
        >
          {formatPnl(pnl, pnlPercent)}
        </StatusPill>
      )
    },
  },
  {
    id: "actions",
    header: "",
    align: "right",
    className: "w-12",
    cell: (share) => (
      <button
        type="button"
        aria-label={`Actions for ${share.symbol}`}
        className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
      </button>
    ),
  },
]

/** Stacked mobile card layout rendered below the `md` breakpoint. */
export function ShareMobileCard(share: ShareHolding) {
  const { avgValue, currentValue, pnl, pnlPercent } = getShareTotals(share)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {share.scriptName}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {share.symbol} · {share.qty} qty
          </p>
        </div>
        <StatusPill
          tone={pnl >= 0 ? "success" : "danger"}
          className="font-display tabular-nums"
        >
          {formatPnl(pnl, pnlPercent)}
        </StatusPill>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-lg font-medium text-foreground tabular-nums">
          {CURRENCY_FORMATTER.format(currentValue)}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          Avg {CURRENCY_FORMATTER.format(avgValue)}
        </p>
      </div>
    </div>
  )
}
