import type { DefaultValues } from "react-hook-form"
import type { BankAccount } from "@/features/directory/types"
import { resolveBankName } from "@/features/directory/utils"
import {
  calculateMaturityDate,
  formatFdPeriod,
  getFdStatus,
  getTodayIsoDate,
} from "@/features/fds/utils"
import type { ExcelColumn } from "@/lib/export-excel"
import {
  MF_SIP_FREQUENCY_LABELS,
  type MutualFundFormInput,
  type RdFormInput,
} from "./schemas"
import type {
  MutualFund,
  RdRecord,
  RdStatus,
  SipActiveFilter,
  SipCategory,
  SipItem,
} from "./types"

/** Resolves whether an RD or Mutual Fund item is marked active (defaults to `true` for legacy docs). */
export function isSipItemActive(item: SipItem): boolean {
  if (item.kind === "rd") return item.data.isActive ?? true
  return (
    item.data.isActive ??
    (item.data.status !== "paused" && item.data.status !== "completed")
  )
}

/** Derives RD status from its end date (falling back to legacy maturityDate). */
export function getRdStatus(
  rd: Pick<RdRecord, "endDate" | "maturityDate">
): RdStatus {
  return getFdStatus(rd.endDate ?? rd.maturityDate ?? "")
}

/** Computes mutual fund units rounded to 4 decimals from amount and NAV. */
export function calculateUnits(amount?: number | null, nav?: number | null): number | null {
  if (
    typeof amount !== "number" ||
    typeof nav !== "number" ||
    !Number.isFinite(amount) ||
    !Number.isFinite(nav) ||
    amount <= 0 ||
    nav <= 0
  ) {
    return null
  }
  return Number((amount / nav).toFixed(4))
}

/** Builds default form values for adding or editing an RD. */
export function toRdFormValues(rd?: RdRecord | null): DefaultValues<RdFormInput> {
  if (rd) {
    return {
      bankId: rd.bankId ?? null,
      bankName: rd.bankName,
      depositAmount: rd.depositAmount,
      interestRate: rd.interestRate,
      period: rd.period ?? 1,
      periodUnit: rd.periodUnit ?? "years",
      startDate: rd.startDate,
      endDate: rd.endDate ?? rd.maturityDate ?? "",
      isActive: rd.isActive ?? true,
    }
  }

  const startDate = getTodayIsoDate()
  return {
    bankId: null,
    bankName: "",
    depositAmount: undefined,
    interestRate: undefined,
    period: 1,
    periodUnit: "years",
    startDate,
    endDate: calculateMaturityDate(startDate, 1, "years"),
    isActive: true,
  }
}

/** Normalizes RD form input into a Firestore document payload. */
export function buildRdPayload(input: RdFormInput) {
  return {
    bankId: input.bankId ?? null,
    bankName: input.bankName.trim(),
    depositAmount: input.depositAmount,
    interestRate: input.interestRate,
    period: input.period,
    periodUnit: input.periodUnit,
    startDate: input.startDate,
    endDate: input.endDate,
    isActive: input.isActive,
  }
}

/** Builds default form values for adding or editing a Mutual Fund. */
export function toMfFormValues(
  mf?: MutualFund | null
): DefaultValues<MutualFundFormInput> {
  const today = getTodayIsoDate()
  if (mf) {
    return {
      fundName: mf.fundName,
      planType: mf.planType,
      folioNumber: mf.folioNumber,
      investmentType: mf.investmentType,
      bankId: mf.bankId ?? null,
      bankName: mf.bankName ?? "",
      sipAmount: mf.sipAmount ?? undefined,
      frequency: mf.frequency ?? "monthly",
      startDate: mf.startDate ?? today,
      endDate: mf.endDate ?? "",
      installmentDay: mf.installmentDay ?? null,
      status: mf.status ?? "active",
      isActive:
        mf.isActive ?? (mf.status !== "paused" && mf.status !== "completed"),
      investmentAmount: mf.investmentAmount ?? undefined,
      investmentDate: mf.investmentDate ?? today,
      purchaseNav: mf.purchaseNav ?? undefined,
      unitsPurchased: mf.unitsPurchased ?? undefined,
    }
  }

  return {
    fundName: "",
    planType: "direct",
    folioNumber: "",
    investmentType: "sip",
    bankId: null,
    bankName: "",
    sipAmount: undefined,
    frequency: "monthly",
    startDate: today,
    endDate: "",
    installmentDay: null,
    status: "active",
    isActive: true,
    investmentAmount: undefined,
    investmentDate: today,
    purchaseNav: undefined,
    unitsPurchased: undefined,
  }
}

/** Normalizes Mutual Fund form input into a Firestore document payload. */
export function buildMfPayload(
  input: MutualFundFormInput,
  existing?: MutualFund | null
) {
  const isSip = input.investmentType === "sip"

  let totalInvested = existing?.totalInvested ?? 0
  let totalUnits = existing?.totalUnits ?? 0

  if (!existing) {
    totalInvested = !isSip ? (input.investmentAmount ?? 0) : 0
    totalUnits = !isSip ? (input.unitsPurchased ?? 0) : 0
  } else if (!isSip && existing.investmentType === "lump_sum") {
    const amountDiff =
      (input.investmentAmount ?? 0) - (existing.investmentAmount ?? 0)
    const unitsDiff =
      (input.unitsPurchased ?? 0) - (existing.unitsPurchased ?? 0)
    totalInvested = Number(Math.max(0, existing.totalInvested + amountDiff).toFixed(2))
    totalUnits = Number(Math.max(0, existing.totalUnits + unitsDiff).toFixed(4))
  }

  return {
    fundName: input.fundName.trim(),
    planType: input.planType,
    folioNumber: input.folioNumber.trim(),
    investmentType: input.investmentType,
    bankId: input.bankId ?? null,
    bankName: (input.bankName ?? "").trim(),
    sipAmount: isSip ? (input.sipAmount ?? null) : null,
    frequency: isSip ? (input.frequency ?? null) : null,
    startDate: isSip ? (input.startDate ?? null) : null,
    endDate: isSip && input.endDate ? input.endDate : null,
    installmentDay: isSip
      ? (input.installmentDay ?? existing?.installmentDay ?? null)
      : null,
    status: isSip
      ? input.isActive
        ? "active"
        : existing?.status === "completed"
          ? "completed"
          : "paused"
      : null,
    isActive: input.isActive,
    investmentAmount: isSip ? null : (input.investmentAmount ?? null),
    investmentDate: isSip ? null : (input.investmentDate ?? null),
    purchaseNav: isSip ? null : (input.purchaseNav ?? null),
    unitsPurchased: isSip ? null : (input.unitsPurchased ?? null),
    totalInvested,
    totalUnits,
  }
}

/** Returns the unified category key (`rd`, `sip`, or `lump_sum`) for a SIP item. */
export function getSipCategory(item: SipItem): SipCategory {
  if (item.kind === "rd") return "rd"
  return item.data.investmentType === "sip" ? "sip" : "lump_sum"
}

/** Returns the primary numeric amount for sorting and export. */
export function getSipAmount(item: SipItem): number {
  if (item.kind === "rd") return item.data.depositAmount
  return item.data.investmentType === "sip"
    ? (item.data.sipAmount ?? 0)
    : (item.data.investmentAmount ?? item.data.totalInvested)
}

/** Returns the ISO start/investment date used for sorting and export filtering. */
export function getSipStartDate(item: SipItem): string {
  if (item.kind === "rd") return item.data.startDate
  return item.data.investmentType === "sip"
    ? (item.data.startDate ?? "")
    : (item.data.investmentDate ?? "")
}

/** Resolves the primary display name for an RD or Mutual Fund item. */
export function getSipTitle(item: SipItem, banks: BankAccount[]): string {
  if (item.kind === "rd") {
    return (
      resolveBankName(banks, item.data.bankId, item.data.bankName) ||
      "Recurring Deposit"
    )
  }
  return item.data.fundName
}

/** Applies search, category filter, active status filter, and sort order across combined RD and MF items. */
export function filterAndSortSipItems(
  items: SipItem[],
  search: string,
  categories: SipCategory[],
  sort: string,
  banks: BankAccount[],
  activeFilters: SipActiveFilter[] = []
): SipItem[] {
  const query = search.trim().toLowerCase()
  const filtered = items.filter((item) => {
    const matchesCat =
      categories.length === 0 || categories.includes(getSipCategory(item))
    if (!matchesCat) return false
    if (activeFilters.length > 0) {
      const state: SipActiveFilter = isSipItemActive(item)
        ? "active"
        : "inactive"
      if (!activeFilters.includes(state)) return false
    }
    if (!query) return true
    if (item.kind === "rd") {
      return getSipTitle(item, banks).toLowerCase().includes(query)
    }
    const mf = item.data
    const bankLabel = resolveBankName(banks, mf.bankId, mf.bankName ?? "")
    return (
      mf.fundName.toLowerCase().includes(query) ||
      mf.folioNumber.toLowerCase().includes(query) ||
      bankLabel.toLowerCase().includes(query)
    )
  })

  if (sort === "amount_desc") {
    return [...filtered].sort((a, b) => getSipAmount(b) - getSipAmount(a))
  }
  if (sort === "start_desc") {
    return [...filtered].sort((a, b) =>
      getSipStartDate(b).localeCompare(getSipStartDate(a))
    )
  }
  if (sort === "name_asc") {
    return [...filtered].sort((a, b) =>
      getSipTitle(a, banks).localeCompare(getSipTitle(b, banks))
    )
  }
  return filtered
}

/** Builds Excel column definitions covering RD, SIP, and Lump sum items. */
export function buildSipExportColumns(
  banks: BankAccount[]
): ExcelColumn<SipItem>[] {
  return [
    {
      header: "Type",
      key: "type",
      width: 14,
      value: (item) => {
        const cat = getSipCategory(item)
        if (cat === "rd") return "RD"
        return cat === "sip" ? "MF - SIP" : "MF - Lump sum"
      },
    },
    {
      header: "Name",
      key: "name",
      width: 26,
      value: (item) => getSipTitle(item, banks),
    },
    {
      header: "Scheme type",
      key: "schemeType",
      width: 14,
      value: (item) =>
        item.kind === "mf"
          ? item.data.planType === "direct"
            ? "Direct"
            : "Regular"
          : "",
    },
    {
      header: "Folio number",
      key: "folio",
      width: 18,
      value: (item) => (item.kind === "mf" ? item.data.folioNumber : ""),
    },
    {
      header: "Amount (INR)",
      key: "amount",
      width: 16,
      numFmt: "#,##0",
      value: (item) => getSipAmount(item),
    },
    {
      header: "Rate (%)",
      key: "rate",
      width: 12,
      numFmt: "0.00",
      value: (item) => (item.kind === "rd" ? item.data.interestRate : ""),
    },
    {
      header: "Period / Frequency",
      key: "cadence",
      width: 18,
      value: (item) => {
        if (item.kind === "rd") {
          return item.data.period && item.data.periodUnit
            ? formatFdPeriod({
                tenure: item.data.period,
                tenureUnit: item.data.periodUnit,
              })
            : ""
        }
        return item.data.investmentType === "sip" && item.data.frequency
          ? MF_SIP_FREQUENCY_LABELS[item.data.frequency]
          : ""
      },
    },
    {
      header: "Start date",
      key: "startDate",
      width: 14,
      value: (item) => getSipStartDate(item),
    },
    {
      header: "End date",
      key: "endDate",
      width: 14,
      value: (item) =>
        item.kind === "rd"
          ? (item.data.endDate ?? item.data.maturityDate ?? "")
          : (item.data.endDate ?? ""),
    },
    {
      header: "Bank",
      key: "bank",
      width: 20,
      value: (item) =>
        resolveBankName(
          banks,
          item.data.bankId,
          item.data.bankName ?? ""
        ),
    },
    {
      header: "Status",
      key: "status",
      width: 12,
      value: (item) => {
        if (!isSipItemActive(item)) return "Inactive"
        if (item.kind === "rd") {
          const s = getRdStatus(item.data)
          return s === "maturing" ? "Maturing" : s === "matured" ? "Matured" : "Active"
        }
        return item.data.status
          ? item.data.status.charAt(0).toUpperCase() + item.data.status.slice(1)
          : "Active"
      },
    },
  ]
}
