"use client"

import { LandmarkIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BankAccount } from "@/features/directory/types"
import { resolveBankName } from "@/features/directory/utils"
import { formatFdPeriod } from "@/features/fds/utils"
import { formatInr, formatIsoDate } from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import type { RdRecord, RdStatus } from "../types"
import { getRdStatus } from "../utils"

const RD_STATUS_LABELS: Record<RdStatus, string> = {
  active: "Active",
  maturing: "Maturing",
  matured: "Matured",
}

interface RdCardProps {
  rd: RdRecord
  banks?: BankAccount[]
  onSelect: (rd: RdRecord) => void
  onEdit: (rd: RdRecord) => void
  onDelete: (rd: RdRecord) => void
}

/** Clickable amber-keyed Recurring Deposit card matching the unified SIPs card layout. */
export function RdCard({
  rd,
  banks = [],
  onSelect,
  onEdit,
  onDelete,
}: RdCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const bankLabel =
    resolveBankName(banks, rd.bankId, rd.bankName) || "Recurring Deposit"
  const status = getRdStatus(rd)
  const periodLabel =
    rd.period && rd.periodUnit
      ? formatFdPeriod({ tenure: rd.period, tenureUnit: rd.periodUnit })
      : null
  const endDate = rd.endDate ?? rd.maturityDate ?? ""
  const rowTint =
    status === "matured"
      ? "bg-tertiary/4 hover:bg-tertiary/8"
      : status === "maturing"
        ? "bg-comp-2/6 hover:bg-comp-2/12 dark:bg-comp-2/4 dark:hover:bg-comp-2/8"
        : "bg-card hover:bg-card/85"

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(rd)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onSelect(rd)
        }
      }}
      className={cn(
        "flex h-full cursor-pointer flex-col gap-5 rounded-3xl p-5 text-left transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        rowTint
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-comp-2-soft text-amber-900 dark:text-comp-2"
          >
            <LandmarkIcon className="size-4" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h3 className="header-text truncate text-base">{bankLabel}</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
              {periodLabel || "Recurring deposit"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <StatusPill tone="warning">RD</StatusPill>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${bankLabel}`}
                onClick={(event) => event.stopPropagation()}
                className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(event) => event.stopPropagation()}
              className="w-36 min-w-36 ring-0"
            >
              <DropdownMenuItem onSelect={() => onEdit(rd)}>
                <PencilIcon strokeWidth={1.75} />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => onDelete(rd)}
              >
                <Trash2Icon strokeWidth={1.75} />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Amount</p>
          <p className="font-display text-2xl font-medium text-foreground tabular-nums">
            {maskAmount(formatInr(rd.depositAmount), showAmounts)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Rate</p>
          <p className="font-display text-sm font-medium text-foreground tabular-nums">
            {rd.interestRate.toFixed(2)}%
          </p>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-1 text-xs tabular-nums">
        <span className="truncate text-muted-foreground">
          {formatIsoDate(rd.startDate)}
          {endDate ? ` → ${formatIsoDate(endDate)}` : ""}
        </span>
        <span
          className={cn(
            "shrink-0 font-medium",
            status === "matured"
              ? "text-rose-900 dark:text-tertiary"
              : status === "maturing"
                ? "text-amber-900 dark:text-comp-2"
                : "text-muted-foreground"
          )}
        >
          {RD_STATUS_LABELS[status]}
        </span>
      </div>
    </article>
  )
}
