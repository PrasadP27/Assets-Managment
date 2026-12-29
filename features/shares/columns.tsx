import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import type { DataTableColumn } from "@/components/data-table/types"
import { maskAmount } from "@/lib/privacy-store"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ShareHolding } from "./types"
import { getShareTotals } from "./utils"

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

export interface ShareRowActions {
  onEdit: (share: ShareHolding) => void
  onDelete: (share: ShareHolding) => void
  showAmount?: boolean
}

/** Formats signed P&L amount with percentage delta. */
function formatPnl(pnl: number, pnlPercent: number): string {
  const sign = pnl >= 0 ? "+" : "-"
  return `${sign}${CURRENCY_FORMATTER.format(Math.abs(pnl))} (${sign}${Math.abs(pnlPercent).toFixed(1)}%)`
}

/** Renders the row actions dropdown menu with Edit and Delete controls. */
function ShareActionsMenu({
  share,
  onEdit,
  onDelete,
}: { share: ShareHolding } & ShareRowActions) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${share.scriptName}`}
          className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36 min-w-36 ring-0">
        <DropdownMenuItem onSelect={() => onEdit(share)}>
          <PencilIcon strokeWidth={1.75} />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(share)}>
          <Trash2Icon strokeWidth={1.75} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Builds desktop Shares holdings table columns wired to Edit and Delete actions. */
export function createShareColumns({
  onEdit,
  onDelete,
  showAmount = true,
}: ShareRowActions): DataTableColumn<ShareHolding>[] {
  return [
    {
      id: "scriptName",
      header: "Scrip name",
      cell: (share) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{share.scriptName}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {share.exchange}
            {share.brokerName ? ` · ${share.brokerName}` : ""}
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
        const { avgValue, avgPrice } = getShareTotals(share)
        return (
          <div className="flex flex-col items-end">
            <span className="font-medium text-foreground tabular-nums">
              {maskAmount(CURRENCY_FORMATTER.format(avgValue), showAmount)}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {showAmount ? `${PRICE_FORMATTER.format(avgPrice)} / share` : "••••"}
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
        const { currentValue, effectiveCurrentPrice } = getShareTotals(share)
        return (
          <div className="flex flex-col items-end">
            <span className="font-medium text-foreground tabular-nums">
              {maskAmount(CURRENCY_FORMATTER.format(currentValue), showAmount)}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {showAmount ? `${PRICE_FORMATTER.format(effectiveCurrentPrice)} / share` : "••••"}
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
            tone={showAmount ? (pnl >= 0 ? "success" : "danger") : "neutral"}
            className="font-display tabular-nums"
          >
            {maskAmount(formatPnl(pnl, pnlPercent), showAmount)}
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
        <ShareActionsMenu share={share} onEdit={onEdit} onDelete={onDelete} />
      ),
    },
  ]
}

/** Stacked mobile card layout rendered below the `md` breakpoint. */
export function ShareMobileCard({
  share,
  onEdit,
  onDelete,
  showAmount = true,
}: { share: ShareHolding } & ShareRowActions) {
  const { avgValue, currentValue, pnl, pnlPercent } = getShareTotals(share)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {share.scriptName}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {share.exchange} · {share.qty} qty
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StatusPill
            tone={showAmount ? (pnl >= 0 ? "success" : "danger") : "neutral"}
            className="font-display tabular-nums"
          >
            {maskAmount(formatPnl(pnl, pnlPercent), showAmount)}
          </StatusPill>
          <ShareActionsMenu share={share} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-lg font-medium text-foreground tabular-nums">
          {maskAmount(CURRENCY_FORMATTER.format(currentValue), showAmount)}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          Avg {maskAmount(CURRENCY_FORMATTER.format(avgValue), showAmount)}
        </p>
      </div>
    </div>
  )
}
