import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import type { DataTableColumn } from "@/components/data-table/types"
import { RollingNumber } from "@/components/rolling-number"
import { cn } from "@/lib/utils"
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

const PNL_ZERO_EPSILON = 0.005

/** Formats signed P&L amount with percentage delta (`+` profit, `-` loss, unsigned when flat). */
function formatPnl(pnl: number, pnlPercent: number): string {
  if (Math.abs(pnl) < PNL_ZERO_EPSILON) {
    return `${CURRENCY_FORMATTER.format(0)} (0.0%)`
  }
  const sign = pnl > 0 ? "+" : "-"
  return `${sign}${CURRENCY_FORMATTER.format(Math.abs(pnl))} (${sign}${Math.abs(pnlPercent).toFixed(1)}%)`
}

/** Renders inline color-coded P&L text (green profit, red loss, blue flat, muted when hidden/unpriced). */
function PnlValue({
  pnl,
  pnlPercent,
  showAmount,
  className,
}: {
  pnl: number | null
  pnlPercent: number | null
  showAmount: boolean
  className?: string
}) {
  if (pnl === null || pnlPercent === null) {
    return (
      <span className={cn("text-muted-foreground tabular-nums", className)}>
        —
      </span>
    )
  }
  const colorClass = !showAmount
    ? "text-muted-foreground"
    : Math.abs(pnl) < PNL_ZERO_EPSILON
      ? "text-blue-700 dark:text-blue-400"
      : pnl > 0
        ? "text-emerald-700 dark:text-primary"
        : "text-rose-700 dark:text-tertiary"

  return (
    <span
      className={cn(
        "font-display font-medium whitespace-nowrap tabular-nums",
        colorClass,
        className
      )}
    >
      <RollingNumber
        value={formatPnl(pnl, pnlPercent)}
        masked={!showAmount}
      />
    </span>
  )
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
      header: "Script name",
      cell: (share) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{share.scriptName}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {[share.symbol, share.exchange, share.brokerName]
              .filter(Boolean)
              .join(" · ")}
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
      header: "Avg / share",
      align: "right",
      cell: (share) => {
        const { avgPrice } = getShareTotals(share)
        return (
          <span className="font-medium text-foreground tabular-nums">
            <RollingNumber
              value={PRICE_FORMATTER.format(avgPrice)}
              masked={!showAmount}
            />
          </span>
        )
      },
    },
    {
      id: "currentValue",
      header: "Current value",
      align: "right",
      cell: (share) => {
        const { currentValue, effectiveCurrentPrice } = getShareTotals(share)
        if (currentValue === null || effectiveCurrentPrice === null) {
          return (
            <span className="text-sm text-muted-foreground tabular-nums">—</span>
          )
        }
        return (
          <div className="flex flex-col items-end">
            <span className="font-medium text-foreground tabular-nums">
              <RollingNumber
                value={PRICE_FORMATTER.format(effectiveCurrentPrice)}
                masked={!showAmount}
              />
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              <RollingNumber
                value={`Total ${CURRENCY_FORMATTER.format(currentValue)}`}
                masked={!showAmount}
              />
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
          <PnlValue
            pnl={pnl}
            pnlPercent={pnlPercent}
            showAmount={showAmount}
            className="text-sm"
          />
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
  const {
    avgPrice,
    currentValue,
    effectiveCurrentPrice,
    pnl,
    pnlPercent,
  } = getShareTotals(share)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {share.scriptName}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {[share.symbol, share.exchange, `${share.qty} qty`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <PnlValue
            pnl={pnl}
            pnlPercent={pnlPercent}
            showAmount={showAmount}
            className="px-1 text-xs"
          />
          <ShareActionsMenu share={share} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-lg font-medium text-foreground tabular-nums">
          {effectiveCurrentPrice !== null ? (
            <RollingNumber
              value={PRICE_FORMATTER.format(effectiveCurrentPrice)}
              masked={!showAmount}
            />
          ) : (
            "—"
          )}
        </p>
        <div className="flex flex-col items-end gap-0.5 text-xs text-muted-foreground tabular-nums">
          {currentValue !== null ? (
            <RollingNumber
              value={`Total ${CURRENCY_FORMATTER.format(currentValue)}`}
              masked={!showAmount}
            />
          ) : null}
          <RollingNumber
            value={`Avg ${PRICE_FORMATTER.format(avgPrice)} / share`}
            masked={!showAmount}
          />
        </div>
      </div>
    </div>
  )
}
