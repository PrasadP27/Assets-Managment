"use client"

import Link from "next/link"
import {
  BriefcaseIcon,
  Building2Icon,
  FileTextIcon,
  MapPinIcon,
  StoreIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"
import { RollingNumber } from "@/components/rolling-number"
import { getTodayIsoDate } from "@/features/fds/utils"
import { formatInr, formatIsoDate } from "@/lib/format"
import { maskAmount, usePrivacyStore } from "@/lib/privacy-store"
import { cn } from "@/lib/utils"
import { INCOME_FREQUENCY_LABELS, INCOME_TYPE_LABELS } from "../schemas"
import type { IncomeAssetType, OtherIncomeAsset } from "../types"
import {
  calculateShareAmount,
  formatIncomeTiming,
  getAgreementEndDate,
  getIncomeStatus,
} from "../utils"

const ASSET_TYPE_ICONS: Record<IncomeAssetType, LucideIcon> = {
  property: Building2Icon,
  shop: StoreIcon,
  land: MapPinIcon,
  other: BriefcaseIcon,
}

const OWNER_TONES = [
  "bg-primary",
  "bg-comp-1",
  "bg-brand-secondary",
  "bg-comp-2",
  "bg-tertiary",
] as const

/** Parses an ISO date into local midnight ms without UTC shifting. */
function parseLocalMs(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number)
  if (!year || !month || !day) return Number.NaN
  return new Date(year, month - 1, day).getTime()
}

/** Computes clamped 0–100% elapsed progress between agreement start and end dates. */
function getAgreementProgress(startDate: string, endDate: string): number {
  const start = parseLocalMs(startDate)
  const end = parseLocalMs(endDate)
  const today = parseLocalMs(getTodayIsoDate())
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0
  return Math.round(
    Math.min(100, Math.max(0, ((today - start) / (end - start)) * 100))
  )
}

/** Resolves calm tinted hero card tokens keeping crisp text contrast in light and dark modes. */
function getHeroTheme(
  status: ReturnType<typeof getIncomeStatus>,
  expectedGross: number,
  deposit: number
) {
  if (status === "on_rent" && expectedGross > 0) {
    return {
      card: "bg-[color-mix(in_srgb,var(--card)_82%,var(--primary))] dark:bg-primary-soft text-foreground",
      chip: "bg-emerald-950/10 text-emerald-950 dark:bg-primary/20 dark:text-[#58F4A8]",
      dot: "bg-emerald-700 dark:bg-[#58F4A8]",
      value: "text-emerald-950 dark:text-[#58F4A8]",
      muted: "text-emerald-950/75 dark:text-neutral-300",
      label: "On rent",
    }
  }
  if (deposit > 0) {
    return {
      card: "bg-[color-mix(in_srgb,var(--card)_84%,var(--comp-1))] dark:bg-comp-1-soft text-foreground",
      chip: "bg-blue-950/10 text-blue-950 dark:bg-comp-1/25 dark:text-[#567FFE]",
      dot: "bg-blue-700 dark:bg-[#567FFE]",
      value: "text-blue-950 dark:text-[#567FFE]",
      muted: "text-blue-950/75 dark:text-neutral-300",
      label: status === "on_rent" ? "On rent · No income" : "Empty",
    }
  }
  return {
    card: "bg-card text-foreground",
    chip: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
    value: "text-muted-foreground",
    muted: "text-muted-foreground",
    label: status === "on_rent" ? "On rent · No income" : "Empty",
  }
}

/** Single label-value row separated by quiet bottom hairlines inside ledger cards. */
function LedgerRow({
  label,
  value,
  numeric = false,
  last = false,
}: {
  label: string
  value: string
  numeric?: boolean
  last?: boolean
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 py-3 text-sm",
        !last && "border-b border-border/50"
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-right font-medium text-foreground",
          numeric && "font-display tabular-nums"
        )}
      >
        {value}
      </span>
    </div>
  )
}

/** Compact KPI summary card with a soft semantic icon well. */
function StatTile({
  icon: Icon,
  iconClass,
  label,
  value,
  meta,
}: {
  icon: LucideIcon
  iconClass: string
  label: string
  value: string
  meta: string
}) {
  return (
    <div className="flex items-start gap-3.5 rounded-3xl bg-card p-5">
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-2xl",
          iconClass
        )}
      >
        <Icon className="size-4.5" strokeWidth={1.75} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 truncate font-display text-xl leading-tight font-medium text-foreground tabular-nums">
          {value}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
          {meta}
        </p>
      </div>
    </div>
  )
}

/** Agreement tenure progress card or quiet prompt to add an agreement. */
function AgreementCard({
  asset,
  endDate,
}: {
  asset: OtherIncomeAsset
  endDate: string | null
}) {
  const hasAgreement =
    asset.agreementMade && Boolean(asset.agreementStartDate) && Boolean(endDate)
  if (!hasAgreement) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-card p-5 md:p-6">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <FileTextIcon className="size-4.5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="header-text text-sm text-foreground">
              No agreement added
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Add start date and agreement period
            </p>
          </div>
        </div>
        <Link
          href={`/other-incomes/${asset.id}/edit`}
          className="inline-flex h-9 shrink-0 items-center rounded-xl bg-muted px-3.5 font-display text-xs font-medium text-foreground transition-colors hover:bg-muted/80"
        >
          <span className="translate-y-[0.04em] leading-none">
            Add agreement
          </span>
        </Link>
      </div>
    )
  }

  const progress = getAgreementProgress(
    asset.agreementStartDate ?? "",
    endDate ?? ""
  )
  const isEnded = progress >= 100
  const dates = [
    {
      label: "Start",
      value: asset.agreementStartDate
        ? formatIsoDate(asset.agreementStartDate)
        : "—",
    },
    {
      label: "Period",
      value: asset.agreementPeriodMonths
        ? `${asset.agreementPeriodMonths} mo`
        : "—",
    },
    { label: "End", value: endDate ? formatIsoDate(endDate) : "—" },
  ]

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="header-text text-base text-foreground">Agreement</h3>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tabular-nums",
            isEnded
              ? "bg-comp-2-soft text-amber-950 dark:text-[#FFEB7B]"
              : "bg-[color-mix(in_srgb,var(--card)_78%,var(--primary))] text-emerald-950 dark:bg-primary-soft dark:text-[#58F4A8]"
          )}
        >
          {isEnded ? "Ended" : `${progress}% elapsed`}
        </span>
      </div>

      <div
        className={cn(
          "h-2.5 w-full overflow-hidden rounded-full",
          isEnded
            ? "bg-amber-950/10 dark:bg-comp-2-soft"
            : "bg-emerald-950/10 dark:bg-primary-soft"
        )}
        aria-hidden="true"
      >
        <div
          style={{ width: `${progress}%` }}
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
            isEnded ? "bg-amber-500 dark:bg-comp-2" : "bg-[#05CA98] dark:bg-primary"
          )}
        />
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {dates.map((item) => (
          <div key={item.label} className="min-w-0">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-1 truncate font-display text-sm font-medium text-foreground tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Proportional ownership split card with semantic Asset Flow series colors. */
function OwnershipCard({
  asset,
  expectedGross,
  showAmounts,
}: {
  asset: OtherIncomeAsset
  expectedGross: number
  showAmounts: boolean
}) {
  const rows = asset.jointHolders.map((holder, idx) => ({
    key: `${holder.name}-${idx}`,
    name: holder.name,
    percent: holder.sharePercent,
    tone: OWNER_TONES[idx % OWNER_TONES.length],
  }))

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="header-text text-base text-foreground">
          Ownership split
        </h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          {rows.length} {rows.length === 1 ? "owner" : "owners"} · 100%
        </span>
      </div>

      <div
        className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted/70"
        aria-hidden="true"
      >
        {rows.map((row) => (
          <div
            key={row.key}
            style={{ width: `${Math.max(0, row.percent)}%` }}
            className={cn("h-full", row.tone)}
          />
        ))}
      </div>

      <div className="flex flex-col">
        {rows.map((row, idx) => (
          <div
            key={row.key}
            className={cn(
              "flex items-center justify-between gap-3 py-2.5 text-sm",
              idx < rows.length - 1 && "border-b border-border/50"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5 text-foreground">
              <span className={cn("size-2.5 shrink-0 rounded-full", row.tone)} />
              <span className="truncate font-medium">{row.name}</span>
            </span>
            <span className="flex shrink-0 items-center gap-4 font-display tabular-nums">
              {expectedGross > 0 ? (
                <span className="text-xs text-muted-foreground">
                  {maskAmount(
                    formatInr(calculateShareAmount(expectedGross, row.percent)),
                    showAmounts
                  )}
                </span>
              ) : null}
              <span className="w-12 text-right font-medium text-foreground">
                {row.percent}%
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Split dossier layout: sticky colored asset card on the left, structured detail cards on the right. */
export function AssetDetailsPanel({ asset }: { asset: OtherIncomeAsset }) {
  const showAmounts = usePrivacyStore((state) => state.showAmounts)
  const status = getIncomeStatus(asset)
  const endDate = getAgreementEndDate(asset)
  const isJoint = asset.ownershipType === "joint"
  const isRecurring =
    asset.incomeMode === "recurring" && Boolean(asset.recurringIncome)
  const isLumpSum =
    asset.incomeMode === "lump_sum" && Boolean(asset.lumpSumAmount)
  const expectedGross = isRecurring
    ? (asset.recurringIncome ?? 0)
    : isLumpSum
      ? (asset.lumpSumAmount ?? 0)
      : 0
  const deposit = asset.depositTaken ?? 0
  const theme = getHeroTheme(status, expectedGross, deposit)
  const TypeIcon = ASSET_TYPE_ICONS[asset.type]

  const heroLabel =
    expectedGross > 0
      ? isRecurring
        ? "Expected rent"
        : "Expected payment"
      : deposit > 0
        ? "Deposit held"
        : "Expected income"

  const rawHeroValue =
    expectedGross > 0
      ? formatInr(expectedGross)
      : deposit > 0
        ? formatInr(deposit)
        : null

  const timingText = formatIncomeTiming(
    asset.frequency,
    asset.incomeTiming,
    asset.incomeDay
  )

  const scheduleText = isRecurring
    ? [
        asset.frequency ? INCOME_FREQUENCY_LABELS[asset.frequency] : null,
        timingText,
      ]
        .filter(Boolean)
        .join(" · ")
    : isLumpSum
      ? asset.lumpSumDate
        ? `Single payment · ${formatIsoDate(asset.lumpSumDate)}`
        : "Single payment"
      : deposit > 0
        ? "No rent or payment scheduled"
        : "Add rent or payment in Edit"

  const termRows = [
    { label: "Occupancy", value: asset.isOnRent ? "On rent / lent" : "Empty" },
    {
      label: "Payment type",
      value: isRecurring ? "Repeating" : isLumpSum ? "Single payment" : "None",
    },
    ...(isRecurring && asset.frequency
      ? [
          {
            label: "Schedule",
            value: timingText
              ? `${INCOME_FREQUENCY_LABELS[asset.frequency]} · ${timingText}`
              : INCOME_FREQUENCY_LABELS[asset.frequency],
            numeric: true,
          },
        ]
      : []),
    ...(isLumpSum && asset.lumpSumDate
      ? [
          {
            label: "Payment date",
            value: formatIsoDate(asset.lumpSumDate),
            numeric: true,
          },
        ]
      : []),
  ]

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <aside
        className={cn(
          "flex flex-col justify-between gap-10 rounded-3xl p-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start xl:col-span-4 md:p-7",
          theme.card
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-2xl",
              theme.chip
            )}
          >
            <TypeIcon className="size-5" strokeWidth={1.75} />
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap",
              theme.chip
            )}
          >
            <span className={cn("size-1.5 rounded-full", theme.dot)} />
            {theme.label}
          </span>
        </div>

        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl leading-tight font-medium tracking-[-0.02em] text-foreground md:text-3xl">
            {asset.name}
          </h2>
          <p className={cn("mt-1.5 text-sm", theme.muted)}>
            {INCOME_TYPE_LABELS[asset.type]}
            {asset.address ? ` · ${asset.address}` : " · No address added"}
          </p>
        </div>

        <div className="min-w-0">
          <p className={cn("text-xs font-medium", theme.muted)}>{heroLabel}</p>
          <p
            className={cn(
              "mt-1.5 font-display leading-none font-medium tracking-[-0.03em] tabular-nums",
              expectedGross > 0 || deposit > 0 ? "text-4xl" : "text-3xl",
              theme.value
            )}
          >
            {rawHeroValue ? (
              <RollingNumber value={rawHeroValue} masked={!showAmounts} />
            ) : (
              "No income set"
            )}
          </p>
          <p className={cn("mt-2.5 text-sm tabular-nums", theme.muted)}>
            {scheduleText}
          </p>
        </div>
      </aside>

      <div className="flex flex-col gap-5 lg:col-span-7 xl:col-span-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatTile
            icon={WalletIcon}
            iconClass="bg-comp-1-soft text-blue-700 dark:text-[#567FFE]"
            label="Deposit held"
            value={maskAmount(formatInr(deposit), showAmounts)}
            meta={deposit > 0 ? "Security deposit" : "None recorded"}
          />
          <StatTile
            icon={isJoint ? UsersIcon : UserIcon}
            iconClass="bg-brand-secondary-soft text-violet-700 dark:text-[#936BFF]"
            label="Ownership"
            value={isJoint ? "Joint" : "Single"}
            meta={
              isJoint
                ? `${asset.jointHolders.length} ${asset.jointHolders.length === 1 ? "owner" : "owners"} total`
                : "100% single owner"
            }
          />
        </div>

        <section className="flex flex-col rounded-3xl bg-card p-5 md:p-6">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h3 className="header-text text-base text-foreground">Terms</h3>
            <span className="text-xs text-muted-foreground">
              {INCOME_TYPE_LABELS[asset.type]}
            </span>
          </div>
          <div>
            {termRows.map((row, idx) => (
              <LedgerRow
                key={row.label}
                label={row.label}
                value={row.value}
                numeric={row.numeric}
                last={idx === termRows.length - 1}
              />
            ))}
          </div>
        </section>

        <AgreementCard asset={asset} endDate={endDate} />

        {isJoint && asset.jointHolders.length > 0 ? (
          <OwnershipCard
            asset={asset}
            expectedGross={expectedGross}
            showAmounts={showAmounts}
          />
        ) : null}
      </div>
    </div>
  )
}
