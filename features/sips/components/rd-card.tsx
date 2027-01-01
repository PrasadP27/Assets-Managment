"use client"

import {
  ArrowUpRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { RollingNumber } from "@/components/rolling-number"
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
import { usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import type { RdRecord, RdStatus } from "../types"
import { getRdStatus, isSipItemActive } from "../utils"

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
  const isActive = isSipItemActive({ kind: "rd", data: rd })
  const periodLabel =
    rd.period && rd.periodUnit
      ? formatFdPeriod({ tenure: rd.period, tenureUnit: rd.periodUnit })
      : null
  const endDate = rd.endDate ?? rd.maturityDate ?? ""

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
        !isActive && "opacity-75",
        status === "matured"
          ? "bg-[color-mix(in_srgb,white_80%,var(--tertiary))] hover:bg-[color-mix(in_srgb,white_74%,var(--tertiary))] dark:bg-[color-mix(in_srgb,var(--card)_82%,var(--tertiary))] dark:hover:bg-[color-mix(in_srgb,var(--card)_76%,var(--tertiary))]"
          : "bg-[color-mix(in_srgb,white_70%,var(--comp-2))] hover:bg-[color-mix(in_srgb,white_62%,var(--comp-2))] dark:bg-[color-mix(in_srgb,var(--card)_82%,var(--comp-2))] dark:hover:bg-[color-mix(in_srgb,var(--card)_76%,var(--comp-2))]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="header-text min-w-0 flex-1 truncate text-lg leading-snug text-foreground">
          {bankLabel}
        </h3>

        <div className="-mt-2 -mr-2 flex shrink-0 items-center gap-1.5">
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
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-neutral-900 shadow-xs transition-colors duration-200 hover:bg-neutral-50 dark:hover:bg-white/90"
          >
            <ArrowUpRightIcon className="size-4" strokeWidth={1.75} />
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-display text-3xl leading-none font-medium tracking-[-0.02em] text-foreground tabular-nums">
            <RollingNumber
              value={formatInr(rd.depositAmount)}
              masked={!showAmounts}
            />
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

        <div className="flex flex-col gap-1 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate font-medium text-foreground/80">
              {[
                `${rd.interestRate.toFixed(2)}% p.a.`,
                periodLabel,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <span
              className={cn(
                "shrink-0 font-medium",
                !isActive
                  ? "text-foreground/65"
                  : status === "matured"
                    ? "text-rose-900 dark:text-tertiary"
                    : status === "maturing"
                      ? "text-amber-900 dark:text-comp-2"
                      : "text-foreground/65"
              )}
            >
              {isActive ? RD_STATUS_LABELS[status] : "Not active"}
            </span>
          </div>
          <span className="truncate text-foreground/65">
            {endDate
              ? `${formatIsoDate(rd.startDate)} – ${formatIsoDate(endDate)}`
              : `Started ${formatIsoDate(rd.startDate)}`}
          </span>
        </div>
      </div>
    </article>
  )
}
