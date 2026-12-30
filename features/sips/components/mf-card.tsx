"use client"

import {
  HistoryIcon,
  LayersIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BankAccount } from "@/features/directory/types"
import { resolveBankName } from "@/features/directory/utils"
import { formatDecimal, formatInr, formatIsoDate } from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import { MF_SIP_FREQUENCY_LABELS } from "../schemas"
import type { MutualFund } from "../types"

interface MfCardProps {
  mf: MutualFund
  banks?: BankAccount[]
  onSelect: (mf: MutualFund) => void
  onLogTx: (mf: MutualFund) => void
  onViewHistory: (mf: MutualFund) => void
  onEdit: (mf: MutualFund) => void
  onDelete: (mf: MutualFund) => void
}

/** Clickable Mutual Fund card visually distinguishing SIP (mint) from Lump sum (violet). */
export function MfCard({
  mf,
  banks = [],
  onSelect,
  onLogTx,
  onViewHistory,
  onEdit,
  onDelete,
}: MfCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const isSip = mf.investmentType === "sip"
  const bankLabel = resolveBankName(banks, mf.bankId, mf.bankName ?? "")
  const schemeLabel = mf.planType === "direct" ? "Direct" : "Regular"
  const subtitle = [
    schemeLabel,
    isSip && mf.frequency ? MF_SIP_FREQUENCY_LABELS[mf.frequency] : null,
    mf.folioNumber || null,
  ]
    .filter(Boolean)
    .join(" · ")
  const displayAmount = isSip
    ? (mf.sipAmount ?? 0)
    : (mf.investmentAmount ?? mf.totalInvested)
  const primaryDate = isSip ? mf.startDate : mf.investmentDate
  const dateText = primaryDate
    ? `${formatIsoDate(primaryDate)}${isSip && mf.endDate ? ` → ${formatIsoDate(mf.endDate)}` : ""}`
    : "No date"

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(mf)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onSelect(mf)
        }
      }}
      className="flex h-full cursor-pointer flex-col gap-5 rounded-3xl bg-card p-5 text-left transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-card/85 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              isSip
                ? "bg-primary-soft text-emerald-900 dark:text-primary"
                : "bg-brand-secondary-soft text-violet-900 dark:text-brand-secondary"
            )}
          >
            {isSip ? (
              <RepeatIcon className="size-4" strokeWidth={1.75} />
            ) : (
              <LayersIcon className="size-4" strokeWidth={1.75} />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="header-text truncate text-base">{mf.fundName}</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <StatusPill
            tone={isSip ? "success" : "neutral"}
            className={
              isSip
                ? undefined
                : "bg-brand-secondary-soft text-violet-900 dark:text-brand-secondary"
            }
          >
            {isSip ? "SIP" : "Lump sum"}
          </StatusPill>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${mf.fundName}`}
                onClick={(event) => event.stopPropagation()}
                className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(event) => event.stopPropagation()}
              className="w-44 min-w-44 ring-0"
            >
              <DropdownMenuItem onSelect={() => onLogTx(mf)}>
                <PlusIcon strokeWidth={1.75} />
                Log transaction
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onViewHistory(mf)}>
                <HistoryIcon strokeWidth={1.75} />
                History
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onEdit(mf)}>
                <PencilIcon strokeWidth={1.75} />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => onDelete(mf)}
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
            {isSip ? "SIP amount" : "Invested"}
          </p>
          <p className="font-display text-2xl font-medium text-foreground tabular-nums">
            {maskAmount(formatInr(displayAmount), showAmounts)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">
            {isSip ? "Invested" : "Units"}
          </p>
          <p className="font-display text-sm font-medium text-foreground tabular-nums">
            {isSip
              ? maskAmount(formatInr(mf.totalInvested), showAmounts)
              : mf.totalUnits > 0
                ? formatDecimal(mf.totalUnits, 3)
                : "—"}
          </p>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 pt-1 text-xs text-muted-foreground tabular-nums">
        <span className="truncate">{dateText}</span>
        <span className="truncate font-medium">{bankLabel || "No bank"}</span>
      </div>
    </article>
  )
}
