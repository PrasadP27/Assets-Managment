import { MoreHorizontalIcon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import type { DataTableColumn, StatusTone } from "@/components/data-table/types"
import type { FdStatus, FixedDeposit } from "./types"

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

export const FD_STATUS_META: Record<FdStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "success" },
  maturing: { label: "Maturing", tone: "warning" },
  matured: { label: "Matured", tone: "danger" },
}

/** Formats an amount in INR with no decimal places. */
export function formatInr(amount: number): string {
  return CURRENCY_FORMATTER.format(amount)
}

/** Formats an ISO date string into `DD MMM YYYY`. */
export function formatFdDate(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(isoDate))
}

/** Column definitions for the desktop Fixed Deposits table. */
export const FD_COLUMNS: DataTableColumn<FixedDeposit>[] = [
  {
    id: "fdNumber",
    header: "FD number",
    cell: (fd) => (
      <span className="font-medium text-foreground tabular-nums">
        {fd.fdNumber}
      </span>
    ),
  },
  {
    id: "bank",
    header: "Bank",
    cell: (fd) => (
      <div className="flex flex-col">
        <span className="font-medium text-foreground">{fd.bank}</span>
        <span className="text-xs text-muted-foreground">{fd.accountHolder}</span>
      </div>
    ),
  },
  {
    id: "principal",
    header: "Principal",
    align: "right",
    cell: (fd) => (
      <span className="font-medium text-foreground tabular-nums">
        {formatInr(fd.principal)}
      </span>
    ),
  },
  {
    id: "rate",
    header: "Rate",
    align: "right",
    cell: (fd) => (
      <span className="text-foreground tabular-nums">
        {fd.interestRate.toFixed(2)}%
      </span>
    ),
  },
  {
    id: "maturityDate",
    header: "Maturity",
    cell: (fd) => (
      <span className="text-foreground tabular-nums">
        {formatFdDate(fd.maturityDate)}
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (fd) => {
      const meta = FD_STATUS_META[fd.status]
      return <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
    },
  },
  {
    id: "actions",
    header: "",
    align: "right",
    className: "w-12",
    cell: (fd) => (
      <button
        type="button"
        aria-label={`Actions for ${fd.fdNumber}`}
        className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
      </button>
    ),
  },
]

/** Stacked mobile card layout rendered below the `md` breakpoint. */
export function FdMobileCard(fd: FixedDeposit) {
  const meta = FD_STATUS_META[fd.status]
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{fd.bank}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {fd.fdNumber} · {fd.accountHolder}
          </p>
        </div>
        <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
      </div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-lg font-medium text-foreground tabular-nums">
          {formatInr(fd.principal)}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {fd.interestRate.toFixed(2)}% · {formatFdDate(fd.maturityDate)}
        </p>
      </div>
    </div>
  )
}
