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

/** Tinted borderless Recurring Deposit card matching the hero KPI layout. */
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
  const metaParts = [
    `${rd.interestRate.toFixed(2)}%`,
    periodLabel,
    `${formatIsoDate(rd.startDate)}${endDate ? ` → ${formatIsoDate(endDate)}` : ""}`,
  ].filter(Boolean)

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
        "flex h-full cursor-pointer flex-col justify-between gap-6 rounded-3xl p-6 text-left transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        status === "matured"
          ? "bg-[color-mix(in_srgb,var(--card)_84%,var(--tertiary))] hover:bg-[color-mix(in_srgb,var(--card)_78%,var(--tertiary))] dark:bg-[color-mix(in_srgb,var(--card)_82%,var(--tertiary))] dark:hover:bg-[color-mix(in_srgb,var(--card)_76%,var(--tertiary))]"
          : "bg-[color-mix(in_srgb,var(--card)_78%,var(--comp-2))] hover:bg-[color-mix(in_srgb,var(--card)_70%,var(--comp-2))] dark:bg-[color-mix(in_srgb,var(--card)_82%,var(--comp-2))] dark:hover:bg-[color-mix(in_srgb,var(--card)_76%,var(--comp-2))]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="header-text min-w-0 flex-1 truncate text-lg leading-snug text-foreground">
          {bankLabel}
        </h3>

        <div className="flex shrink-0 items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${bankLabel}`}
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
            {maskAmount(formatInr(rd.depositAmount), showAmounts)}
          </p>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap",
              status === "matured"
                ? "bg-tertiary text-neutral-900 dark:text-white"
                : "bg-comp-2 text-neutral-900"
            )}
          >
            RD
          </span>
        </div>

        <p className="truncate text-sm text-foreground/70 tabular-nums">
          {metaParts.join(" · ")}
          {" · "}
          <span
            className={cn(
              status === "matured"
                ? "font-medium text-rose-900 dark:text-tertiary"
                : status === "maturing"
                  ? "font-medium text-amber-900 dark:text-comp-2"
                  : undefined
            )}
          >
            {RD_STATUS_LABELS[status]}
          </span>
        </p>
      </div>
    </article>
  )
}
