"use client"

import Link from "next/link"
import {
  HistoryIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { StatusPill } from "@/components/data-table/status-pill"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Member } from "@/features/directory/types"
import { resolveMemberName } from "@/features/directory/utils"
import { formatInr, formatIsoDate, formatOrdinalDay } from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { INCOME_FREQUENCY_LABELS, INCOME_TYPE_LABELS } from "../schemas"
import type { OtherIncomeAsset } from "../types"
import {
  calculateShareAmount,
  getAgreementDates,
  isAgreementReminderDue,
} from "../utils"

interface IncomeCardProps {
  asset: OtherIncomeAsset
  members?: Member[]
  onLogIncome: (asset: OtherIncomeAsset) => void
  onDelete: (asset: OtherIncomeAsset) => void
}

/** Borderless other-income asset card linking to the dedicated history screen. */
export function IncomeCard({
  asset,
  members = [],
  onLogIncome,
  onDelete,
}: IncomeCardProps) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const isJoint = asset.ownershipType === "joint"
  const isRecurring = asset.incomeMode === "recurring" && asset.recurringIncome
  const isLumpSum = asset.incomeMode === "lump_sum" && asset.lumpSumAmount
  const grossExpected = isRecurring
    ? (asset.recurringIncome ?? 0)
    : isLumpSum
      ? (asset.lumpSumAmount ?? 0)
      : 0
  const myExpected = calculateShareAmount(grossExpected, asset.mySharePercent)
  const { reminderDate } = getAgreementDates(asset)
  const reminderDue = isAgreementReminderDue(reminderDate)

  return (
    <article className="flex flex-col gap-4 rounded-3xl bg-card p-5 transition-colors duration-150">
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/other-incomes/${asset.id}`}
          className="group min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl"
        >
          <div className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full bg-primary"
              aria-hidden="true"
            />
            <h3 className="header-text truncate text-base group-hover:underline">
              {asset.name}
            </h3>
          </div>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {INCOME_TYPE_LABELS[asset.type]}
            {asset.address ? ` · ${asset.address}` : ""}
          </p>
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          {asset.isOnRent ? (
            <StatusPill tone={reminderDue ? "warning" : "success"}>
              {reminderDue ? "Review due" : "On rent"}
            </StatusPill>
          ) : (
            <StatusPill tone="neutral">Empty</StatusPill>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${asset.name}`}
                className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <MoreHorizontalIcon className="size-4" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 min-w-40 ring-0">
              <DropdownMenuItem asChild>
                <Link href={`/other-incomes/${asset.id}`}>
                  <HistoryIcon strokeWidth={1.75} />
                  History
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
        </div>
      </div>

      <Link
        href={`/other-incomes/${asset.id}`}
        className="flex items-end justify-between gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div>
          <p className="text-xs text-muted-foreground">
            {isRecurring
              ? isJoint
                ? "Your share"
                : "Recurring income"
              : isLumpSum
                ? "Single payment"
                : asset.isOnRent
                  ? "No rent set"
                  : "Currently empty"}
          </p>
          <p className="font-display text-2xl font-medium text-foreground tabular-nums">
            {grossExpected > 0 ? maskAmount(formatInr(myExpected), showAmounts) : "—"}
          </p>
          {isJoint && grossExpected > 0 ? (
            <p className="text-xs text-muted-foreground tabular-nums">
              {asset.mySharePercent}% of {maskAmount(formatInr(grossExpected), showAmounts)}
            </p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Received</p>
          <p className="font-display text-sm font-medium text-foreground tabular-nums">
            {maskAmount(formatInr(asset.myTotalReceived), showAmounts)}
          </p>
        </div>
      </Link>

      {isJoint ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-muted/50 px-3.5 py-2 text-xs text-muted-foreground tabular-nums">
          <span className="font-medium text-foreground">
            You {asset.mySharePercent}%
          </span>
          {asset.jointHolders.map((holder, idx) => (
            <span key={`${holder.memberId ?? holder.name}-${idx}`}>
              · {resolveMemberName(members, holder.memberId, holder.name)}{" "}
              {holder.sharePercent}%
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <span className="truncate text-xs text-muted-foreground tabular-nums">
          {isRecurring && asset.incomeDay && asset.frequency
            ? `${formatOrdinalDay(asset.incomeDay)} · ${INCOME_FREQUENCY_LABELS[asset.frequency]}`
            : isLumpSum && asset.lumpSumDate
              ? formatIsoDate(asset.lumpSumDate)
              : asset.depositTaken > 0
                ? `Deposit ${maskAmount(formatInr(asset.depositTaken), showAmounts)}`
                : "View history"}
        </span>
        <button
          type="button"
          onClick={() => onLogIncome(asset)}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-muted/80 px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <PlusIcon className="size-3.5" strokeWidth={2} />
          Add log
        </button>
      </div>
    </article>
  )
}
