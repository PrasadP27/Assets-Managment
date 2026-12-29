"use client"

import {
  CheckIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import type { StatusTone } from "@/components/data-table/types"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BankAccount } from "@/features/directory/types"
import { resolveBankName } from "@/features/directory/utils"
import { formatInr, formatIsoDate } from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { RD_FREQUENCY_LABELS } from "../schemas"
import type { RdRecord, RdStatus } from "../types"
import { getRdStatus } from "../utils"

const RD_STATUS_META: Record<RdStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "success" },
  maturing: { label: "Maturing", tone: "warning" },
  matured: { label: "Matured", tone: "danger" },
  completed: { label: "Completed", tone: "neutral" },
}

interface RdCardProps {
  rd: RdRecord
  banks?: BankAccount[]
  isIncrementing: boolean
  onIncrementPaid: (rd: RdRecord) => void
  onEdit: (rd: RdRecord) => void
  onDelete: (rd: RdRecord) => void
}

/** Borderless Recurring Deposit card with instalment progress and quick `+1 paid` action. */
export function RdCard({
  rd,
  banks = [],
  isIncrementing,
  onIncrementPaid,
  onEdit,
  onDelete,
}: RdCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const bankLabel = resolveBankName(banks, rd.bankId, rd.bankName)
  const status = getRdStatus(rd)
  const meta = RD_STATUS_META[status]
  const progress = Math.min(
    100,
    Math.round((rd.paidInstalments / Math.max(1, rd.totalInstalments)) * 100)
  )
  const isCompleted = rd.paidInstalments >= rd.totalInstalments

  return (
    <article className="flex flex-col gap-5 rounded-3xl bg-card p-5 transition-colors duration-150">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full bg-comp-2"
              aria-hidden="true"
            />
            <h3 className="header-text truncate text-base">{bankLabel}</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            RD · {RD_FREQUENCY_LABELS[rd.frequency]} · {rd.interestRate.toFixed(2)}%
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${bankLabel}`}
                className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36 min-w-36 ring-0">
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
          <p className="text-xs text-muted-foreground">
            {RD_FREQUENCY_LABELS[rd.frequency]} deposit
          </p>
          <p className="font-display text-2xl font-medium text-foreground tabular-nums">
            {maskAmount(formatInr(rd.depositAmount), showAmounts)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Paid so far</p>
          <p className="font-display text-sm font-medium text-foreground tabular-nums">
            {maskAmount(formatInr(rd.paidInstalments * rd.depositAmount), showAmounts)}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <span className="text-muted-foreground">
            {rd.paidInstalments} / {rd.totalInstalments} instalments
          </span>
          <span className="font-medium text-foreground">{progress}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-comp-2 transition-[transform] duration-200 origin-left"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatIsoDate(rd.startDate)} → {formatIsoDate(rd.maturityDate)}
        </span>
        <button
          type="button"
          disabled={isCompleted || isIncrementing}
          onClick={() => onIncrementPaid(rd)}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-muted/80 px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {isCompleted ? (
            <>
              <CheckIcon className="size-3.5" strokeWidth={2} />
              Done
            </>
          ) : (
            <>
              <PlusIcon className="size-3.5" strokeWidth={2} />1 paid
            </>
          )}
        </button>
      </div>
    </article>
  )
}
