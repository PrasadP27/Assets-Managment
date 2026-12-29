"use client"

import {
  HistoryIcon,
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
import {
  formatDecimal,
  formatInr,
  formatIsoDate,
  formatOrdinalDay,
} from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { MF_SIP_FREQUENCY_LABELS } from "../schemas"
import type { MfSipStatus, MutualFund } from "../types"

const MF_STATUS_META: Record<
  MfSipStatus,
  { label: string; tone: StatusTone }
> = {
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  completed: { label: "Completed", tone: "neutral" },
}

interface MfCardProps {
  mf: MutualFund
  onLogTx: (mf: MutualFund) => void
  onViewHistory: (mf: MutualFund) => void
  onEdit: (mf: MutualFund) => void
  onDelete: (mf: MutualFund) => void
}

/** Borderless Mutual Fund card supporting both SIP and Lump Sum plans. */
export function MfCard({
  mf,
  onLogTx,
  onViewHistory,
  onEdit,
  onDelete,
}: MfCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const isSip = mf.investmentType === "sip"
  const statusMeta = isSip && mf.status ? MF_STATUS_META[mf.status] : null
  const avgNav = mf.totalUnits > 0 ? mf.totalInvested / mf.totalUnits : null

  return (
    <article className="flex flex-col gap-5 rounded-3xl bg-card p-5 transition-colors duration-150">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full bg-brand-secondary"
              aria-hidden="true"
            />
            <h3 className="header-text truncate text-base">{mf.fundName}</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {isSip ? "SIP" : "Lump sum"} ·{" "}
            {mf.planType === "direct" ? "Direct" : "Regular"}
            {mf.folioNumber ? ` · ${mf.folioNumber}` : ""}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {statusMeta ? (
            <StatusPill tone={statusMeta.tone}>{statusMeta.label}</StatusPill>
          ) : (
            <StatusPill tone="neutral">Lump sum</StatusPill>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${mf.fundName}`}
                className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44 min-w-44 ring-0">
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
            {isSip ? "SIP amount" : "Invested amount"}
          </p>
          <p className="font-display text-2xl font-medium text-foreground tabular-nums">
            {maskAmount(
              isSip ? formatInr(mf.sipAmount ?? 0) : formatInr(mf.totalInvested),
              showAmounts
            )}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Units</p>
          <p className="font-display text-sm font-medium text-foreground tabular-nums">
            {formatDecimal(mf.totalUnits, 3)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-muted/50 px-3.5 py-2.5 text-xs">
        <div>
          <p className="text-muted-foreground">
            {isSip ? "Total invested" : "Purchase date"}
          </p>
          <p className="font-display font-medium text-foreground tabular-nums">
            {isSip
              ? maskAmount(formatInr(mf.totalInvested), showAmounts)
              : mf.investmentDate
                ? formatIsoDate(mf.investmentDate)
                : "—"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground">Avg NAV</p>
          <p className="font-display font-medium text-foreground tabular-nums">
            {avgNav !== null ? maskAmount(formatInr(avgNav, true), showAmounts) : "—"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-muted-foreground tabular-nums">
          {isSip && mf.frequency && mf.installmentDay
            ? `${MF_SIP_FREQUENCY_LABELS[mf.frequency]} · ${formatOrdinalDay(mf.installmentDay)}`
            : mf.purchaseNav
              ? `Entry NAV ${maskAmount(formatInr(mf.purchaseNav, true), showAmounts)}`
              : "Tracked fund"}
        </span>
        <button
          type="button"
          onClick={() => onLogTx(mf)}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-muted/80 px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <PlusIcon className="size-3.5" strokeWidth={2} />
          Log tx
        </button>
      </div>
    </article>
  )
}
