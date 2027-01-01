"use client"

import {
  ArrowUpRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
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
import { cn } from "@/lib/utils"
import { MF_SIP_FREQUENCY_LABELS } from "../schemas"
import type { MutualFund } from "../types"

interface MfCardProps {
  mf: MutualFund
  banks?: BankAccount[]
  onSelect: (mf: MutualFund) => void
  onEdit: (mf: MutualFund) => void
  onDelete: (mf: MutualFund) => void
}

/** Tinted borderless Mutual Fund card (`comp-1` for SIP, `brand-secondary` for Lump sum). */
export function MfCard({
  mf,
  banks = [],
  onSelect,
  onEdit,
  onDelete,
}: MfCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const isSip = mf.investmentType === "sip"
  const bankLabel = resolveBankName(banks, mf.bankId, mf.bankName ?? "")
  const schemeLabel = mf.planType === "direct" ? "Direct" : "Regular"
  const displayAmount = isSip
    ? (mf.sipAmount ?? 0)
    : (mf.investmentAmount ?? mf.totalInvested)
  const primaryDate = isSip ? mf.startDate : mf.investmentDate
  const dateText = primaryDate
    ? `${formatIsoDate(primaryDate)}${isSip && mf.endDate ? ` → ${formatIsoDate(mf.endDate)}` : ""}`
    : null
  const metaParts = [
    schemeLabel,
    isSip && mf.frequency ? MF_SIP_FREQUENCY_LABELS[mf.frequency] : null,
    dateText,
    bankLabel || null,
  ].filter(Boolean)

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
      className={cn(
        "flex h-full cursor-pointer flex-col justify-between gap-6 rounded-3xl p-6 text-left transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        isSip
          ? "bg-[color-mix(in_srgb,var(--card)_84%,var(--comp-1))] hover:bg-[color-mix(in_srgb,var(--card)_78%,var(--comp-1))] dark:bg-[color-mix(in_srgb,var(--card)_78%,var(--comp-1))] dark:hover:bg-[color-mix(in_srgb,var(--card)_72%,var(--comp-1))]"
          : "bg-[color-mix(in_srgb,var(--card)_84%,var(--brand-secondary))] hover:bg-[color-mix(in_srgb,var(--card)_78%,var(--brand-secondary))] dark:bg-[color-mix(in_srgb,var(--card)_78%,var(--brand-secondary))] dark:hover:bg-[color-mix(in_srgb,var(--card)_72%,var(--brand-secondary))]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="header-text min-w-0 flex-1 truncate text-lg leading-snug text-foreground">
          {mf.fundName}
        </h3>

        <div className="flex shrink-0 items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${mf.fundName}`}
                onClick={(event) => event.stopPropagation()}
                className="inline-flex size-9 items-center justify-center rounded-full text-foreground/70 transition-colors duration-150 hover:bg-card/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(event) => event.stopPropagation()}
              className="w-36 min-w-36 ring-0"
            >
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

          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card/90 text-foreground transition-colors duration-200 hover:bg-card"
          >
            <ArrowUpRightIcon className="size-4" strokeWidth={1.75} />
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-display text-3xl leading-none font-medium tracking-[-0.02em] text-foreground tabular-nums">
            {maskAmount(formatInr(displayAmount), showAmounts)}
          </p>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap text-neutral-900 dark:text-white",
              isSip ? "bg-comp-1" : "bg-brand-secondary"
            )}
          >
            {isSip ? "SIP" : "Lump sum"}
          </span>
        </div>

        <p className="truncate text-sm text-foreground/70 tabular-nums">
          {metaParts.join(" · ")}
        </p>
      </div>
    </article>
  )
}
