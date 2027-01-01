import type { DefaultValues } from "react-hook-form"
import { calculateMaturityDate, getTodayIsoDate } from "@/features/fds/utils"
import { formatOrdinalDay } from "@/lib/format"
import { getIncomeTimingOptions, type OtherIncomeFormInput } from "./schemas"
import type {
  IncomeAssetStatus,
  IncomeAssetType,
  IncomeFrequency,
  IncomeScheduleTiming,
  OtherIncomeAsset,
  OwnershipType,
} from "./types"

export interface IncomeFilters {
  types: IncomeAssetType[]
  statuses: IncomeAssetStatus[]
  ownerships: OwnershipType[]
}

export const EMPTY_INCOME_FILTERS: IncomeFilters = {
  types: [],
  statuses: [],
  ownerships: [],
}

/** Splits `total` equally across `ownerCount` owners, summing exactly to `total`. */
export function getEqualOwnerShares(ownerCount: number, total = 100): number[] {
  if (ownerCount <= 0) return []
  const base = Math.floor((total / ownerCount) * 100) / 100
  const remainder = Number((total - base * ownerCount).toFixed(2))
  return Array.from({ length: ownerCount }, (_, idx) =>
    idx === 0 ? Number((base + remainder).toFixed(2)) : base
  )
}

/** Keeps total at 100% by splitting the remainder equally across all other owners. */
export function rebalanceOwnerShares(
  ownerCount: number,
  changedIndex: number,
  nextValue: number
): number[] {
  if (ownerCount <= 0) return []
  if (ownerCount === 1) return [100]
  const clamped = Number(Math.min(100, Math.max(0, nextValue)).toFixed(2))
  const remaining = Number((100 - clamped).toFixed(2))
  const otherShares = getEqualOwnerShares(ownerCount - 1, remaining)
  let otherIdx = 0
  return Array.from({ length: ownerCount }, (_, idx) => {
    if (idx === changedIndex) return clamped
    const share = otherShares[otherIdx] ?? 0
    otherIdx += 1
    return share
  })
}

/** Calculates your share amount from a gross payout and ownership percentage. */
export function calculateShareAmount(
  grossAmount: number,
  sharePercent: number
): number {
  if (!Number.isFinite(grossAmount) || !Number.isFinite(sharePercent)) return 0
  return Number(((grossAmount * sharePercent) / 100).toFixed(2))
}

/** Computes agreement end date from start date and period in months. */
export function getAgreementEndDate(
  asset: Pick<
    OtherIncomeAsset,
    "agreementMade" | "agreementStartDate" | "agreementPeriodMonths"
  >
): string | null {
  if (
    !asset.agreementMade ||
    !asset.agreementStartDate ||
    !asset.agreementPeriodMonths
  ) {
    return null
  }
  const endDate = calculateMaturityDate(
    asset.agreementStartDate,
    asset.agreementPeriodMonths,
    "months"
  )
  return endDate || null
}

/** Formats a readable rent due-date label from duration, timing, and custom day. */
export function formatIncomeTiming(
  frequency: IncomeFrequency | null,
  timing: IncomeScheduleTiming | null | undefined,
  day: number | null
): string | null {
  if (!frequency) return null
  const resolved = timing ?? (day ? "custom" : "start")
  if (resolved !== "custom") {
    return (
      getIncomeTimingOptions(frequency).find((opt) => opt.value === resolved)
        ?.label ?? null
    )
  }
  if (!day) return null
  if (frequency === "monthly") return `${formatOrdinalDay(day)} of month`
  if (frequency === "yearly") return `Day ${day} of year`
  return `After day ${day}`
}

/** Builds default form values for adding or editing an other-income asset. */
export function toIncomeFormValues(
  asset?: OtherIncomeAsset | null
): DefaultValues<OtherIncomeFormInput> {
  if (asset) {
    return {
      name: asset.name,
      type: asset.type,
      address: asset.address,
      isOnRent: asset.isOnRent,
      hasIncome: asset.isOnRent,
      incomeMode: asset.isOnRent
        ? asset.incomeMode && asset.incomeMode !== "none"
          ? asset.incomeMode
          : "recurring"
        : "none",
      ownershipType: asset.ownershipType,
      mySharePercent: asset.mySharePercent,
      jointHolders: asset.jointHolders,
      recurringIncome: asset.recurringIncome ?? undefined,
      incomeTiming: asset.incomeTiming ?? (asset.incomeDay ? "custom" : "start"),
      incomeDay: asset.incomeDay ?? undefined,
      frequency: asset.frequency ?? "monthly",
      lumpSumAmount: asset.lumpSumAmount ?? undefined,
      lumpSumDate: asset.lumpSumDate ?? "",
      agreementMade: asset.agreementMade ?? false,
      agreementStartDate: asset.agreementStartDate ?? getTodayIsoDate(),
      agreementPeriodMonths: asset.agreementPeriodMonths ?? 11,
      depositTaken: asset.depositTaken ?? 0,
    }
  }

  return {
    name: "",
    type: "property",
    address: "",
    isOnRent: true,
    hasIncome: true,
    incomeMode: "recurring",
    ownershipType: "single",
    mySharePercent: 100,
    jointHolders: [],
    recurringIncome: undefined,
    incomeTiming: "start",
    incomeDay: undefined,
    frequency: "monthly",
    lumpSumAmount: undefined,
    lumpSumDate: "",
    agreementMade: false,
    agreementStartDate: getTodayIsoDate(),
    agreementPeriodMonths: 11,
    depositTaken: 0,
  }
}

/** Derives the display status for an other-income asset. */
export function getIncomeStatus(
  asset: Pick<OtherIncomeAsset, "isOnRent">
): IncomeAssetStatus {
  return asset.isOnRent ? "on_rent" : "empty"
}

/** Counts how many filter selections are currently active. */
export function countActiveIncomeFilters(filters: IncomeFilters): number {
  return (
    filters.types.length + filters.statuses.length + filters.ownerships.length
  )
}

/** Normalizes validated asset form values into a Firestore document payload. */
export function buildIncomePayload(input: OtherIncomeFormInput) {
  const isJoint = input.ownershipType === "joint"
  const isOnRent = input.isOnRent
  const hasIncome = isOnRent
  const incomeMode = hasIncome
    ? input.incomeMode === "lump_sum"
      ? "lump_sum"
      : "recurring"
    : "none"
  const isRecurring = incomeMode === "recurring"
  const isLumpSum = incomeMode === "lump_sum"
  const agreementMade = isOnRent && input.agreementMade
  const jointHolders = isJoint
    ? input.jointHolders.map((holder) => ({
        name: holder.name.trim(),
        sharePercent: holder.sharePercent,
      }))
    : []

  const incomeTiming = isRecurring
    ? (input.incomeTiming ?? (input.incomeDay ? "custom" : "start"))
    : null

  return {
    name: input.name.trim(),
    type: input.type,
    address: input.address.trim(),
    isOnRent,
    hasIncome,
    incomeMode,
    ownershipType: input.ownershipType,
    mySharePercent: 100,
    jointHolders,
    recurringIncome: isRecurring ? (input.recurringIncome ?? null) : null,
    incomeTiming,
    incomeDay:
      isRecurring && incomeTiming === "custom" ? (input.incomeDay ?? null) : null,
    frequency: isRecurring ? (input.frequency ?? null) : null,
    lumpSumAmount: isLumpSum ? (input.lumpSumAmount ?? null) : null,
    lumpSumDate: isLumpSum && input.lumpSumDate ? input.lumpSumDate : null,
    agreementMade,
    agreementStartDate: agreementMade ? (input.agreementStartDate ?? null) : null,
    agreementPeriodMonths: agreementMade
      ? (input.agreementPeriodMonths ?? null)
      : null,
    depositTaken: Number.isFinite(input.depositTaken) ? input.depositTaken : 0,
  }
}

/** Returns whether normalized form values differ from the stored asset document. */
export function hasIncomeAssetChanges(
  existing: OtherIncomeAsset,
  next: OtherIncomeFormInput
): boolean {
  const prevPayload = buildIncomePayload({
    name: existing.name,
    type: existing.type,
    address: existing.address,
    isOnRent: existing.isOnRent,
    hasIncome: existing.isOnRent,
    incomeMode: existing.isOnRent
      ? existing.incomeMode && existing.incomeMode !== "none"
        ? existing.incomeMode
        : "recurring"
      : "none",
    ownershipType: existing.ownershipType,
    mySharePercent: existing.mySharePercent,
    jointHolders: existing.jointHolders.map((holder) => ({
      name: holder.name,
      sharePercent: holder.sharePercent,
    })),
    recurringIncome: existing.recurringIncome,
    incomeTiming: existing.incomeTiming ?? (existing.incomeDay ? "custom" : "start"),
    incomeDay: existing.incomeDay,
    frequency: existing.frequency,
    lumpSumAmount: existing.lumpSumAmount,
    lumpSumDate: existing.lumpSumDate,
    agreementMade: existing.agreementMade ?? false,
    agreementStartDate: existing.agreementStartDate,
    agreementPeriodMonths: existing.agreementPeriodMonths,
    depositTaken: existing.depositTaken ?? 0,
  })
  return (
    JSON.stringify(prevPayload) !== JSON.stringify(buildIncomePayload(next))
  )
}

/** Filters other-income assets by search text, type, status, and ownership. */
export function filterIncomeAssets(
  rows: OtherIncomeAsset[],
  search: string,
  filters: IncomeFilters = EMPTY_INCOME_FILTERS
): OtherIncomeAsset[] {
  const query = search.trim().toLowerCase()
  return rows.filter((item) => {
    if (filters.types.length > 0 && !filters.types.includes(item.type)) {
      return false
    }
    if (
      filters.statuses.length > 0 &&
      !filters.statuses.includes(getIncomeStatus(item))
    ) {
      return false
    }
    if (
      filters.ownerships.length > 0 &&
      !filters.ownerships.includes(item.ownershipType)
    ) {
      return false
    }
    if (!query) return true
    return (
      item.name.toLowerCase().includes(query) ||
      item.address.toLowerCase().includes(query) ||
      item.jointHolders.some((holder) =>
        holder.name.toLowerCase().includes(query)
      )
    )
  })
}
