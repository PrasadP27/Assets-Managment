import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import type { DataTableColumn, StatusTone } from "@/components/data-table/types"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FD_HOLDER_LABELS } from "./schemas"
import type { FdStatus, FixedDeposit } from "./types"
import { getFdStatus } from "./utils"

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

export const FD_STATUS_META: Record<
  FdStatus,
  { label: string; tone: StatusTone }
> = {
  active: { label: "Active", tone: "success" },
  maturing: { label: "Maturing", tone: "warning" },
  matured: { label: "Matured", tone: "danger" },
}

export interface FdRowActions {
  onEdit: (fd: FixedDeposit) => void
  onDelete: (fd: FixedDeposit) => void
}

/** Formats an amount in INR with no decimal places. */
export function formatInr(amount: number): string {
  return CURRENCY_FORMATTER.format(amount)
}

/** Formats an ISO date string into `DD MMM YYYY`. */
export function formatFdDate(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(`${isoDate}T00:00:00`))
}

/** Renders the row actions dropdown menu with Edit and Delete controls. */
function FdActionsMenu({
  fd,
  onEdit,
  onDelete,
}: { fd: FixedDeposit } & FdRowActions) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${fd.name}`}
          className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36 min-w-36 ring-0">
        <DropdownMenuItem onSelect={() => onEdit(fd)}>
          <PencilIcon strokeWidth={1.75} />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(fd)}>
          <Trash2Icon strokeWidth={1.75} />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Builds desktop Fixed Deposits table column definitions wired to row actions. */
export function createFdColumns({
  onEdit,
  onDelete,
}: FdRowActions): DataTableColumn<FixedDeposit>[] {
  return [
    {
      id: "fdNumber",
      header: "FD number",
      cell: (fd) => (
        <span className="font-medium text-foreground tabular-nums">
          {fd.fdNumber || "—"}
        </span>
      ),
    },
    {
      id: "name",
      header: "FD name",
      cell: (fd) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{fd.name}</span>
          <span className="text-xs text-muted-foreground">
            {FD_HOLDER_LABELS[fd.holder]}
          </span>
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
        const meta = FD_STATUS_META[getFdStatus(fd.maturityDate)]
        return <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
      },
    },
    {
      id: "actions",
      header: "",
      align: "right",
      className: "w-12",
      cell: (fd) => (
        <FdActionsMenu fd={fd} onEdit={onEdit} onDelete={onDelete} />
      ),
    },
  ]
}

/** Stacked mobile card layout rendered below the `md` breakpoint. */
export function FdMobileCard({
  fd,
  onEdit,
  onDelete,
}: { fd: FixedDeposit } & FdRowActions) {
  const meta = FD_STATUS_META[getFdStatus(fd.maturityDate)]
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">{fd.name}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {fd.fdNumber ? `${fd.fdNumber} · ` : ""}
            {FD_HOLDER_LABELS[fd.holder]}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
          <FdActionsMenu fd={fd} onEdit={onEdit} onDelete={onDelete} />
        </div>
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
