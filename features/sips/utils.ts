import type { DefaultValues } from "react-hook-form"
import {
  calculateMaturityDate,
  getFdStatus,
  getTodayIsoDate,
} from "@/features/fds/utils"
import type {
  MfTransactionFormInput,
  MutualFundFormInput,
  RdFormInput,
} from "./schemas"
import type {
  MfTransactionType,
  MutualFund,
  RdFrequency,
  RdRecord,
  RdStatus,
} from "./types"

const MONTHS_PER_RD_PERIOD: Record<RdFrequency, number> = {
  monthly: 1,
  quarterly: 3,
  half_yearly: 6,
  yearly: 12,
}

/** Calculates an RD maturity date by multiplying total instalments by its frequency period. */
export function calculateRdMaturityDate(
  startDate: string,
  totalInstalments: number,
  frequency: RdFrequency
): string {
  if (!Number.isInteger(totalInstalments) || totalInstalments < 1) return ""
  const totalMonths = totalInstalments * MONTHS_PER_RD_PERIOD[frequency]
  return calculateMaturityDate(startDate, totalMonths, "months")
}

/** Derives RD status from paid progress and maturity date. */
export function getRdStatus(rd: Pick<RdRecord, "maturityDate" | "paidInstalments" | "totalInstalments">): RdStatus {
  if (rd.paidInstalments >= rd.totalInstalments) return "completed"
  return getFdStatus(rd.maturityDate)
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

/** Computes signed invested/unit deltas for a mutual fund transaction. */
export function computeTxDelta(
  type: MfTransactionType,
  amount: number,
  units: number
): { amountDelta: number; unitsDelta: number } {
  const sign = type === "redemption" ? -1 : 1
  return {
    amountDelta: Number((sign * amount).toFixed(2)),
    unitsDelta: Number((sign * units).toFixed(4)),
  }
}

/** Applies a transaction delta to running totals while clamping at zero. */
export function applyTxTotals(
  currentInvested: number,
  currentUnits: number,
  type: MfTransactionType,
  amount: number,
  units: number
) {
  const { amountDelta, unitsDelta } = computeTxDelta(type, amount, units)
  return {
    totalInvested: Number(Math.max(0, currentInvested + amountDelta).toFixed(2)),
    totalUnits: Number(Math.max(0, currentUnits + unitsDelta).toFixed(4)),
  }
}

/** Builds default form values for adding or editing an RD. */
export function toRdFormValues(rd?: RdRecord | null): DefaultValues<RdFormInput> {
  if (rd) {
    return {
      bankId: rd.bankId ?? null,
      bankName: rd.bankName,
      depositAmount: rd.depositAmount,
      interestRate: rd.interestRate,
      startDate: rd.startDate,
      maturityDate: rd.maturityDate,
      frequency: rd.frequency,
      totalInstalments: rd.totalInstalments,
      paidInstalments: rd.paidInstalments,
    }
  }

  const startDate = getTodayIsoDate()
  return {
    bankId: null,
    bankName: "",
    depositAmount: undefined,
    interestRate: undefined,
    startDate,
    maturityDate: calculateRdMaturityDate(startDate, 36, "monthly"),
    frequency: "monthly",
    totalInstalments: 36,
    paidInstalments: 0,
  }
}

/** Normalizes RD form input into a Firestore document payload. */
export function buildRdPayload(input: RdFormInput) {
  return {
    bankId: input.bankId ?? null,
    bankName: input.bankName.trim(),
    depositAmount: input.depositAmount,
    interestRate: input.interestRate,
    startDate: input.startDate,
    maturityDate: input.maturityDate,
    frequency: input.frequency,
    totalInstalments: input.totalInstalments,
    paidInstalments: input.paidInstalments,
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
      sipAmount: mf.sipAmount ?? undefined,
      frequency: mf.frequency ?? "monthly",
      startDate: mf.startDate ?? today,
      endDate: mf.endDate ?? "",
      installmentDay: mf.installmentDay ?? 5,
      status: mf.status ?? "active",
      investmentAmount: mf.investmentAmount ?? undefined,
      investmentDate: mf.investmentDate ?? today,
      purchaseNav: mf.purchaseNav ?? undefined,
      unitsPurchased: mf.unitsPurchased ?? undefined,
      logInitialTx: false,
    }
  }

  return {
    fundName: "",
    planType: "direct",
    folioNumber: "",
    investmentType: "sip",
    sipAmount: undefined,
    frequency: "monthly",
    startDate: today,
    endDate: "",
    installmentDay: 5,
    status: "active",
    investmentAmount: undefined,
    investmentDate: today,
    purchaseNav: undefined,
    unitsPurchased: undefined,
    logInitialTx: false,
    txType: "purchase",
    txDate: today,
    txAmount: undefined,
    txNav: undefined,
    txUnits: undefined,
    txReference: "",
    txNotes: "",
  }
}

/** Extracts an optional initial transaction payload from the MF add form. */
export function extractInitialTx(
  input: MutualFundFormInput
): MfTransactionFormInput | null {
  if (
    !input.logInitialTx ||
    !input.txType ||
    !input.txDate ||
    !input.txAmount ||
    !input.txNav ||
    !input.txUnits
  ) {
    return null
  }
  return {
    type: input.txType,
    date: input.txDate,
    amount: input.txAmount,
    nav: input.txNav,
    units: input.txUnits,
    reference: (input.txReference ?? "").trim(),
    notes: (input.txNotes ?? "").trim(),
  }
}

/** Normalizes Mutual Fund form input into a Firestore document payload. */
export function buildMfPayload(
  input: MutualFundFormInput,
  existing?: MutualFund | null
) {
  const isSip = input.investmentType === "sip"
  const initialTx = existing ? null : extractInitialTx(input)

  let totalInvested = existing?.totalInvested ?? 0
  let totalUnits = existing?.totalUnits ?? 0

  if (!existing) {
    const baseInvested = !isSip ? (input.investmentAmount ?? 0) : 0
    const baseUnits = !isSip ? (input.unitsPurchased ?? 0) : 0
    if (initialTx) {
      const updated = applyTxTotals(
        baseInvested,
        baseUnits,
        initialTx.type,
        initialTx.amount,
        initialTx.units
      )
      totalInvested = updated.totalInvested
      totalUnits = updated.totalUnits
    } else {
      totalInvested = baseInvested
      totalUnits = baseUnits
    }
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
    sipAmount: isSip ? (input.sipAmount ?? null) : null,
    frequency: isSip ? (input.frequency ?? null) : null,
    startDate: isSip ? (input.startDate ?? null) : null,
    endDate: isSip && input.endDate ? input.endDate : null,
    installmentDay: isSip ? (input.installmentDay ?? null) : null,
    status: isSip ? (input.status ?? null) : null,
    investmentAmount: isSip ? null : (input.investmentAmount ?? null),
    investmentDate: isSip ? null : (input.investmentDate ?? null),
    purchaseNav: isSip ? null : (input.purchaseNav ?? null),
    unitsPurchased: isSip ? null : (input.unitsPurchased ?? null),
    totalInvested,
    totalUnits,
  }
}

/** Builds default values for the Log Transaction dialog. */
export function toTxFormValues(): DefaultValues<MfTransactionFormInput> {
  return {
    type: "additional_purchase",
    date: getTodayIsoDate(),
    amount: undefined,
    nav: undefined,
    units: undefined,
    reference: "",
    notes: "",
  }
}

/** Filters RDs by search query matching bank name. */
export function filterRds(rows: RdRecord[], search: string): RdRecord[] {
  const query = search.trim().toLowerCase()
  if (!query) return rows
  return rows.filter((rd) => rd.bankName.toLowerCase().includes(query))
}

/** Filters Mutual Funds by search query matching fund name or folio number. */
export function filterMfs(rows: MutualFund[], search: string): MutualFund[] {
  const query = search.trim().toLowerCase()
  if (!query) return rows
  return rows.filter(
    (mf) =>
      mf.fundName.toLowerCase().includes(query) ||
      mf.folioNumber.toLowerCase().includes(query)
  )
}
