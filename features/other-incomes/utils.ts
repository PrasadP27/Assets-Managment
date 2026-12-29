import type { DefaultValues } from "react-hook-form"
import { calculateMaturityDate, getTodayIsoDate } from "@/features/fds/utils"
import type { IncomeEntryFormInput, OtherIncomeFormInput } from "./schemas"
import type { IncomeEntry, OtherIncomeAsset } from "./types"

/** Calculates your share amount from a gross payout and ownership percentage. */
export function calculateShareAmount(
  grossAmount: number,
  sharePercent: number
): number {
  if (!Number.isFinite(grossAmount) || !Number.isFinite(sharePercent)) return 0
  return Number(((grossAmount * sharePercent) / 100).toFixed(2))
}

/** Computes agreement end date and optional reminder date from start + months. */
export function getAgreementDates(asset: Pick<
  OtherIncomeAsset,
  "agreementMade" | "agreementStartDate" | "agreementPeriodMonths" | "remindAfterMonths"
>): { endDate: string | null; reminderDate: string | null } {
  if (
    !asset.agreementMade ||
    !asset.agreementStartDate ||
    !asset.agreementPeriodMonths
  ) {
    return { endDate: null, reminderDate: null }
  }
  const endDate = calculateMaturityDate(
    asset.agreementStartDate,
    asset.agreementPeriodMonths,
    "months"
  )
  const reminderDate = asset.remindAfterMonths
    ? calculateMaturityDate(
        asset.agreementStartDate,
        asset.remindAfterMonths,
        "months"
      )
    : null
  return { endDate: endDate || null, reminderDate: reminderDate || null }
}

/** Returns whether an asset's agreement reminder date has been reached or passed. */
export function isAgreementReminderDue(
  reminderDate: string | null,
  todayIso: string = getTodayIsoDate()
): boolean {
  if (!reminderDate) return false
  return reminderDate <= todayIso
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
      hasIncome: asset.hasIncome ?? Boolean(asset.recurringIncome),
      incomeMode: asset.incomeMode ?? (asset.recurringIncome ? "recurring" : "none"),
      ownershipType: asset.ownershipType,
      mySharePercent: asset.mySharePercent,
      jointHolders: asset.jointHolders,
      recurringIncome: asset.recurringIncome ?? undefined,
      incomeDay: asset.incomeDay ?? 5,
      frequency: asset.frequency ?? "monthly",
      lumpSumAmount: asset.lumpSumAmount ?? undefined,
      lumpSumDate: asset.lumpSumDate ?? "",
      agreementMade: asset.agreementMade ?? false,
      agreementStartDate: asset.agreementStartDate ?? getTodayIsoDate(),
      agreementPeriodMonths: asset.agreementPeriodMonths ?? 11,
      remindAfterMonths: asset.remindAfterMonths ?? undefined,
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
    incomeDay: 5,
    frequency: "monthly",
    lumpSumAmount: undefined,
    lumpSumDate: "",
    agreementMade: false,
    agreementStartDate: getTodayIsoDate(),
    agreementPeriodMonths: 11,
    remindAfterMonths: undefined,
    depositTaken: 0,
  }
}

/** Normalizes validated asset form values into a Firestore document payload. */
export function buildIncomePayload(
  input: OtherIncomeFormInput,
  existing?: OtherIncomeAsset | null
) {
  const isJoint = input.ownershipType === "joint"
  const isOnRent = input.isOnRent
  const hasIncome = isOnRent && input.hasIncome
  const incomeMode = hasIncome ? input.incomeMode : "none"
  const isRecurring = incomeMode === "recurring"
  const isLumpSum = incomeMode === "lump_sum"
  const agreementMade = isOnRent && input.agreementMade

  return {
    name: input.name.trim(),
    type: input.type,
    address: input.address.trim(),
    isOnRent,
    hasIncome,
    incomeMode,
    ownershipType: input.ownershipType,
    mySharePercent: isJoint ? input.mySharePercent : 100,
    jointHolders: isJoint
      ? input.jointHolders.map((holder) => ({
          memberId: holder.memberId ?? null,
          name: holder.name.trim(),
          sharePercent: holder.sharePercent,
        }))
      : [],
    recurringIncome: isRecurring ? (input.recurringIncome ?? null) : null,
    incomeDay: isRecurring ? (input.incomeDay ?? null) : null,
    frequency: isRecurring ? (input.frequency ?? null) : null,
    lumpSumAmount: isLumpSum ? (input.lumpSumAmount ?? null) : null,
    lumpSumDate: isLumpSum && input.lumpSumDate ? input.lumpSumDate : null,
    agreementMade,
    agreementStartDate: agreementMade ? (input.agreementStartDate ?? null) : null,
    agreementPeriodMonths: agreementMade
      ? (input.agreementPeriodMonths ?? null)
      : null,
    remindAfterMonths:
      agreementMade && input.remindAfterMonths ? input.remindAfterMonths : null,
    depositTaken: Number.isFinite(input.depositTaken) ? input.depositTaken : 0,
    totalReceived: existing?.totalReceived ?? 0,
    myTotalReceived: existing?.myTotalReceived ?? 0,
  }
}

/** Builds default form values for logging or editing a payout entry. */
export function toEntryFormValues(
  asset?: OtherIncomeAsset | null,
  entry?: IncomeEntry | null
): DefaultValues<IncomeEntryFormInput> {
  if (entry) {
    return {
      date: entry.date,
      status: entry.status,
      grossAmount: entry.status === "empty" ? 0 : entry.grossAmount,
      updateRecurringRate: false,
      notes: entry.notes,
    }
  }

  const defaultGross =
    asset?.incomeMode === "recurring"
      ? (asset.recurringIncome ?? undefined)
      : asset?.incomeMode === "lump_sum"
        ? (asset.lumpSumAmount ?? undefined)
        : undefined
  return {
    date: getTodayIsoDate(),
    status: asset && !asset.hasIncome ? "empty" : "received",
    grossAmount: defaultGross,
    updateRecurringRate: false,
    notes: "",
  }
}

/** Recomputes parent received totals after updating or deleting an entry. */
export function computeEntryTotalsDelta(
  totalReceived: number,
  myTotalReceived: number,
  prevEntry: Pick<IncomeEntry, "status" | "grossAmount" | "myShareAmount"> | null,
  nextEntry: Pick<IncomeEntry, "status" | "grossAmount" | "myShareAmount"> | null
) {
  const prevGross = prevEntry?.status === "received" ? prevEntry.grossAmount : 0
  const prevMy = prevEntry?.status === "received" ? prevEntry.myShareAmount : 0
  const nextGross = nextEntry?.status === "received" ? nextEntry.grossAmount : 0
  const nextMy = nextEntry?.status === "received" ? nextEntry.myShareAmount : 0

  return {
    totalReceived: Number(
      Math.max(0, totalReceived - prevGross + nextGross).toFixed(2)
    ),
    myTotalReceived: Number(
      Math.max(0, myTotalReceived - prevMy + nextMy).toFixed(2)
    ),
    changed: prevGross !== nextGross || prevMy !== nextMy,
  }
}

/** Normalizes a payout log entry into its Firestore payload. */
export function buildEntryPayload(
  input: IncomeEntryFormInput,
  mySharePercent: number
) {
  const isEmpty = input.status === "empty"
  const grossAmount = isEmpty ? 0 : (input.grossAmount ?? 0)
  const myShareAmount = isEmpty
    ? 0
    : calculateShareAmount(grossAmount, mySharePercent)

  return {
    date: input.date,
    grossAmount,
    myShareAmount,
    status: input.status,
    notes: input.notes.trim(),
  }
}

/** Filters other-income assets by name, address, or joint holder name. */
export function filterIncomeAssets(
  rows: OtherIncomeAsset[],
  search: string
): OtherIncomeAsset[] {
  const query = search.trim().toLowerCase()
  if (!query) return rows
  return rows.filter(
    (item) =>
      item.name.toLowerCase().includes(query) ||
      item.address.toLowerCase().includes(query) ||
      item.jointHolders.some((holder) =>
        holder.name.toLowerCase().includes(query)
      )
  )
}
