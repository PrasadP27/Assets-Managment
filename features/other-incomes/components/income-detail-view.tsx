"use client"

import Link from "next/link"
import { useCallback, useMemo, useState } from "react"
import {
  ArrowLeftIcon,
  CheckIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"
import { StatusPill } from "@/components/data-table/status-pill"
import type { StatusTone } from "@/components/data-table/types"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuthStore } from "@/features/auth/store"
import { useMembers } from "@/features/directory/hooks"
import type { Member } from "@/features/directory/types"
import { resolveMemberName } from "@/features/directory/utils"
import { formatInr, formatIsoDate, formatOrdinalDay } from "@/lib/format"
import { useCachedQuery, useRevalidate } from "@/lib/query/hooks"
import { cn } from "@/lib/utils"
import { INCOME_FREQUENCY_LABELS, INCOME_TYPE_LABELS } from "../schemas"
import {
  deleteIncomeEntry,
  fetchIncomeEntries,
  fetchOtherIncomeById,
  markEntryReceived,
} from "../service"
import type { IncomeEntry, IncomeEntryStatus, OtherIncomeAsset } from "../types"
import {
  calculateShareAmount,
  getAgreementDates,
  isAgreementReminderDue,
} from "../utils"
import { LogIncomeDialog } from "./log-income-dialog"

const ENTRY_STATUS_META: Record<
  IncomeEntryStatus,
  { label: string; tone: StatusTone }
> = {
  received: { label: "Received", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  empty: { label: "Empty", tone: "neutral" },
}

/** Small labeled detail cell used inside the full asset details grid. */
function DetailItem({
  label,
  value,
  numeric = false,
}: {
  label: string
  value: string
  numeric?: boolean
}) {
  return (
    <div className="rounded-2xl bg-muted/50 px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-sm font-medium text-foreground",
          numeric && "font-display tabular-nums"
        )}
      >
        {value}
      </p>
    </div>
  )
}

/** Shows every field captured for an income asset alongside totals and reminders. */
function AssetDetailsPanel({
  asset,
  members,
}: {
  asset: OtherIncomeAsset
  members: Member[]
}) {
  const { endDate, reminderDate } = getAgreementDates(asset)
  const reminderDue = isAgreementReminderDue(reminderDate)
  const isJoint = asset.ownershipType === "joint"
  const isRecurring = asset.incomeMode === "recurring"
  const isLumpSum = asset.incomeMode === "lump_sum"
  const expectedGross = isRecurring
    ? (asset.recurringIncome ?? 0)
    : isLumpSum
      ? (asset.lumpSumAmount ?? 0)
      : 0
  const myExpected = calculateShareAmount(expectedGross, asset.mySharePercent)

  return (
    <section className="flex flex-col gap-5 rounded-3xl bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="header-text text-xl">{asset.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {INCOME_TYPE_LABELS[asset.type]}
            {asset.address ? ` · ${asset.address}` : " · No address added"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={asset.isOnRent ? "success" : "neutral"}>
            {asset.isOnRent ? "On rent / lent" : "Empty"}
          </StatusPill>
          {reminderDue ? (
            <StatusPill tone="warning">Agreement review due</StatusPill>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DetailItem
          label="Type"
          value={INCOME_TYPE_LABELS[asset.type]}
        />
        <DetailItem
          label="On rent / lent"
          value={asset.isOnRent ? "Yes" : "No (Empty)"}
        />
        <DetailItem
          label="Generates income"
          value={asset.hasIncome ? "Yes" : "No"}
        />
        <DetailItem
          label="Payment type"
          value={
            isRecurring
              ? "Repeating"
              : isLumpSum
                ? "Single payment"
                : "None"
          }
        />

        {isRecurring ? (
          <>
            <DetailItem
              label="Current rent / amount"
              value={asset.recurringIncome ? formatInr(asset.recurringIncome, true) : "—"}
              numeric
            />
            <DetailItem
              label="Repeat day & duration"
              value={
                asset.incomeDay && asset.frequency
                  ? `${formatOrdinalDay(asset.incomeDay)} · ${INCOME_FREQUENCY_LABELS[asset.frequency]}`
                  : "—"
              }
              numeric
            />
          </>
        ) : null}

        {isLumpSum ? (
          <>
            <DetailItem
              label="Single payment amount"
              value={asset.lumpSumAmount ? formatInr(asset.lumpSumAmount, true) : "—"}
              numeric
            />
            <DetailItem
              label="Payment date"
              value={asset.lumpSumDate ? formatIsoDate(asset.lumpSumDate) : "Not set"}
              numeric
            />
          </>
        ) : null}

        {expectedGross > 0 && isJoint ? (
          <DetailItem
            label="Your expected share"
            value={`${formatInr(myExpected, true)} (${asset.mySharePercent}%)`}
            numeric
          />
        ) : null}

        <DetailItem
          label="Deposit taken"
          value={formatInr(asset.depositTaken ?? 0, true)}
          numeric
        />

        <DetailItem
          label="Agreement made"
          value={asset.agreementMade ? "Yes" : "No"}
        />
        {asset.agreementMade ? (
          <>
            <DetailItem
              label="Agreement start"
              value={
                asset.agreementStartDate
                  ? formatIsoDate(asset.agreementStartDate)
                  : "—"
              }
              numeric
            />
            <DetailItem
              label="Agreement period"
              value={
                asset.agreementPeriodMonths
                  ? `${asset.agreementPeriodMonths} months`
                  : "—"
              }
              numeric
            />
            <DetailItem
              label="Agreement end"
              value={endDate ? formatIsoDate(endDate) : "—"}
              numeric
            />
            <DetailItem
              label="Remind after"
              value={
                asset.remindAfterMonths
                  ? `${asset.remindAfterMonths} mo${reminderDate ? ` (${formatIsoDate(reminderDate)})` : ""}`
                  : "Not set"
              }
              numeric
            />
          </>
        ) : null}

        <DetailItem
          label="Ownership"
          value={isJoint ? `Joint (You ${asset.mySharePercent}%)` : "Single (100%)"}
          numeric
        />
        <DetailItem
          label="Received (your share)"
          value={formatInr(asset.myTotalReceived, true)}
          numeric
        />
        {isJoint ? (
          <DetailItem
            label="Received (gross)"
            value={formatInr(asset.totalReceived, true)}
            numeric
          />
        ) : null}
      </div>

      {isJoint && asset.jointHolders.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
          <span className="font-medium text-foreground">
            Ownership split: You {asset.mySharePercent}%
          </span>
          {asset.jointHolders.map((holder, idx) => (
            <span key={`${holder.memberId ?? holder.name}-${idx}`}>
              · {resolveMemberName(members, holder.memberId, holder.name)}{" "}
              {holder.sharePercent}%
            </span>
          ))}
        </div>
      ) : null}
    </section>
  )
}

/** Dedicated history screen showing all captured asset details and editable payout logs. */
export function IncomeDetailView({ assetId }: { assetId: string }) {
  const uid = useAuthStore((state) => state.user?.uid ?? "")
  const { members } = useMembers(uid)
  const revalidate = useRevalidate()
  const assetKey = useMemo(
    () => ["other_income_detail", uid, assetId] as const,
    [uid, assetId]
  )
  const listKey = useMemo(() => ["other_incomes", uid] as const, [uid])
  const entriesKey = useMemo(
    () => ["income_entries", uid, assetId] as const,
    [uid, assetId]
  )

  const assetQuery = useCachedQuery(
    assetKey,
    () => fetchOtherIncomeById(uid, assetId),
    { enabled: Boolean(uid && assetId) }
  )
  const entriesQuery = useCachedQuery(
    entriesKey,
    () => fetchIncomeEntries(uid, assetId),
    { enabled: Boolean(uid && assetId) }
  )

  const [isLogOpen, setIsLogOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<IncomeEntry | null>(null)
  const [deletingEntry, setDeletingEntry] = useState<IncomeEntry | null>(null)
  const [isDeletingEntry, setIsDeletingEntry] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const refreshAll = useCallback(() => {
    void revalidate(assetKey)
    void revalidate(entriesKey)
    void revalidate(listKey)
  }, [revalidate, assetKey, entriesKey, listKey])

  const asset = assetQuery.data ?? null
  const entries = entriesQuery.data ?? []
  const isRefreshing =
    (assetQuery.isFetching && !assetQuery.isLoading) ||
    (entriesQuery.isFetching && !entriesQuery.isLoading)

  const handleMarkReceived = async (entry: IncomeEntry) => {
    if (!asset) return
    setUpdatingId(entry.id)
    try {
      await markEntryReceived(uid, asset, entry)
      toast.success("Marked as received")
      refreshAll()
    } catch {
      toast.error("Could not update log. Please try again")
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDeleteEntry = async () => {
    if (!asset || !deletingEntry) return
    setIsDeletingEntry(true)
    try {
      await deleteIncomeEntry(uid, asset, deletingEntry)
      toast.success("Log deleted")
      setDeletingEntry(null)
      refreshAll()
    } catch {
      toast.error("Could not delete log. Please try again")
    } finally {
      setIsDeletingEntry(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/other-incomes"
          className="inline-flex h-10 items-center gap-2 rounded-2xl bg-card px-4 font-display text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.75} />
          Back to assets
        </Link>

        {asset ? (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="Refresh history"
              onClick={refreshAll}
              className="size-10 rounded-2xl bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RefreshCwIcon
                className={cn("size-4", isRefreshing && "animate-spin")}
                strokeWidth={1.75}
              />
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-2xl bg-card hover:bg-muted"
            >
              <Link href={`/other-incomes/${asset.id}/edit`}>
                <PencilIcon className="size-4" strokeWidth={1.75} />
                Edit asset
              </Link>
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditingEntry(null)
                setIsLogOpen(true)
              }}
              className="h-10 rounded-2xl bg-foreground text-background hover:bg-foreground/90"
            >
              <PlusIcon className="size-4" strokeWidth={2} />
              Add log
            </Button>
          </div>
        ) : null}
      </div>

      {assetQuery.isLoading ? (
        <div className="h-56 rounded-3xl bg-card" />
      ) : null}

      {!assetQuery.isLoading && !asset ? (
        <div className="rounded-3xl bg-card p-12 text-center">
          <p className="subtext">Asset not found or removed</p>
        </div>
      ) : null}

      {asset ? (
        <>
          <AssetDetailsPanel asset={asset} members={members} />

          <section className="flex flex-col gap-3 rounded-3xl bg-card p-5 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="header-text text-base">History logs</h3>
              <span className="text-xs text-muted-foreground tabular-nums">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </span>
            </div>

            {entriesQuery.isLoading ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="h-16 rounded-2xl bg-muted/60" />
                ))}
              </div>
            ) : null}

            {entriesQuery.isError ? (
              <p className="subtext py-8 text-center">
                Could not load history logs. Please try again
              </p>
            ) : null}

            {!entriesQuery.isLoading &&
            !entriesQuery.isError &&
            entries.length === 0 ? (
              <p className="subtext py-8 text-center">
                No logs yet. Use Add log to record rent, a single payment, or an empty period
              </p>
            ) : null}

            {!entriesQuery.isLoading &&
            !entriesQuery.isError &&
            entries.length > 0 ? (
              <div className="flex flex-col gap-2">
                {entries.map((entry) => {
                  const meta = ENTRY_STATUS_META[entry.status]
                  const isEmpty = entry.status === "empty"
                  const isPending = entry.status === "pending"
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-muted/50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill tone={meta.tone}>{meta.label}</StatusPill>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatIsoDate(entry.date)}
                          </span>
                        </div>
                        {!isEmpty && asset.ownershipType === "joint" ? (
                          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                            Gross {formatInr(entry.grossAmount, true)}
                          </p>
                        ) : null}
                        {entry.notes ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {entry.notes}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div className="flex flex-col items-end gap-1.5">
                          <p className="font-display text-sm font-medium text-foreground tabular-nums">
                            {isEmpty
                              ? "—"
                              : formatInr(entry.myShareAmount, true)}
                          </p>
                          {isPending ? (
                            <button
                              type="button"
                              disabled={updatingId === entry.id}
                              onClick={() => void handleMarkReceived(entry)}
                              className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary-soft px-2.5 text-[11px] font-medium text-emerald-900 transition-colors hover:opacity-90 disabled:opacity-50 dark:text-primary"
                            >
                              <CheckIcon className="size-3" strokeWidth={2.25} />
                              Mark received
                            </button>
                          ) : null}
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Actions for log on ${entry.date}`}
                              className="inline-flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <MoreHorizontalIcon
                                className="size-4"
                                strokeWidth={1.75}
                              />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-36 min-w-36 ring-0"
                          >
                            <DropdownMenuItem
                              onSelect={() => {
                                setEditingEntry(entry)
                                setIsLogOpen(true)
                              }}
                            >
                              <PencilIcon strokeWidth={1.75} />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setDeletingEntry(entry)}
                            >
                              <Trash2Icon strokeWidth={1.75} />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}
          </section>

          <LogIncomeDialog
            asset={isLogOpen ? asset : null}
            entry={editingEntry}
            uid={uid}
            onOpenChange={(open) => {
              setIsLogOpen(open)
              if (!open) setEditingEntry(null)
            }}
            onSaved={refreshAll}
          />

          <Dialog
            open={Boolean(deletingEntry)}
            onOpenChange={(open) => {
              if (!open) setDeletingEntry(null)
            }}
          >
            <DialogContent className="p-6 sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Delete log</DialogTitle>
                <DialogDescription>
                  {deletingEntry
                    ? `Delete the log dated ${formatIsoDate(deletingEntry.date)}? Received totals will be adjusted automatically.`
                    : "This action cannot be undone."}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isDeletingEntry}
                  onClick={() => setDeletingEntry(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isDeletingEntry}
                  onClick={() => void handleDeleteEntry()}
                >
                  {isDeletingEntry ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : null}
                  Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : null}
    </div>
  )
}
