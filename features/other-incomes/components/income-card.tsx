"use client"

import Link from "next/link"
import {
  ArrowUpRightIcon,
  EyeIcon,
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
import { formatInr, formatIsoDate } from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import { INCOME_FREQUENCY_LABELS, INCOME_TYPE_LABELS } from "../schemas"
import type { OtherIncomeAsset } from "../types"
import { getIncomeStatus } from "../utils"

interface IncomeCardProps {
  asset: OtherIncomeAsset
  onDelete: (asset: OtherIncomeAsset) => void
}

/** Compact borderless card styled after the hero KPI layout with quick link and status pill. */
export function IncomeCard({ asset, onDelete }: IncomeCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const isJoint = asset.ownershipType === "joint"
  const isRecurring = asset.incomeMode === "recurring" && asset.recurringIncome
  const isLumpSum = asset.incomeMode === "lump_sum" && asset.lumpSumAmount
  const grossExpected = isRecurring
    ? (asset.recurringIncome ?? 0)
    : isLumpSum
      ? (asset.lumpSumAmount ?? 0)
      : 0
  const headlineText =
    grossExpected > 0
      ? maskAmount(formatInr(grossExpected), showAmounts)
      : asset.depositTaken > 0
        ? maskAmount(formatInr(asset.depositTaken), showAmounts)
        : "—"
  const status = getIncomeStatus(asset)

  const badgeLabel = status === "on_rent" ? "On rent" : "Empty"
  const badgeClass =
    status === "on_rent"
      ? "bg-primary text-primary-foreground"
      : "bg-muted text-muted-foreground"

  const hasCoOwners = isJoint && asset.jointHolders.length > 0

  const metaParts = [
    INCOME_TYPE_LABELS[asset.type],
    isRecurring && asset.frequency
      ? INCOME_FREQUENCY_LABELS[asset.frequency]
      : isLumpSum && asset.lumpSumDate
        ? formatIsoDate(asset.lumpSumDate)
        : null,
    grossExpected > 0
      ? asset.depositTaken > 0
        ? `Deposit ${maskAmount(formatInr(asset.depositTaken), showAmounts)}`
        : null
      : asset.depositTaken > 0
        ? "Deposit"
        : "No income",
    hasCoOwners
      ? `${asset.jointHolders.length} ${asset.jointHolders.length === 1 ? "owner" : "owners"}`
      : null,
  ].filter(Boolean)

  return (
    <article className="group relative flex h-full flex-col justify-between gap-6 rounded-3xl bg-card p-6 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-card/85">
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/other-incomes/${asset.id}`}
          className="min-w-0 flex-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <h3 className="header-text truncate text-lg leading-snug text-foreground">
            {asset.name}
          </h3>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${asset.name}`}
                className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 min-w-40 ring-0">
              <DropdownMenuItem asChild>
                <Link href={`/other-incomes/${asset.id}`}>
                  <EyeIcon strokeWidth={1.75} />
                  Details
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/other-incomes/${asset.id}/edit`}>
                  <PencilIcon strokeWidth={1.75} />
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => onDelete(asset)}
              >
                <Trash2Icon strokeWidth={1.75} />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            href={`/other-incomes/${asset.id}`}
            aria-label={`Open ${asset.name}`}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted/80 text-foreground transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-muted active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowUpRightIcon className="size-4" strokeWidth={1.75} />
          </Link>
        </div>
      </div>

      <Link
        href={`/other-incomes/${asset.id}`}
        className="flex flex-col gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-display text-3xl leading-none font-medium tracking-[-0.02em] text-foreground tabular-nums">
            {headlineText}
          </p>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap tabular-nums",
              badgeClass
            )}
          >
            {badgeLabel}
          </span>
        </div>

        <p className="truncate text-sm text-muted-foreground tabular-nums">
          {metaParts.join(" · ")}
        </p>
      </Link>
    </article>
  )
}
