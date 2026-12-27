import type { DefaultValues } from "react-hook-form"
import { getTodayIsoDate } from "@/features/fds/utils"
import type { ShareFormInput } from "./schemas"
import type { ShareHolding, SharePnlFilter } from "./types"

/** Calculates total invested amount including optional brokerage and other charges. */
export function calculateTotalInvestment(
  qty?: number,
  purchasePrice?: number,
  brokerageCharges?: number,
  otherCharges?: number
): number {
  const safeQty = Number.isFinite(qty) && (qty ?? 0) > 0 ? qty! : 0
  const safePrice =
    Number.isFinite(purchasePrice) && (purchasePrice ?? 0) > 0
      ? purchasePrice!
      : 0
  const safeBrokerage =
    Number.isFinite(brokerageCharges) && (brokerageCharges ?? 0) >= 0
      ? brokerageCharges!
      : 0
  const safeOther =
    Number.isFinite(otherCharges) && (otherCharges ?? 0) >= 0
      ? otherCharges!
      : 0

  return Number((safeQty * safePrice + safeBrokerage + safeOther).toFixed(2))
}

/** Computes total invested value, effective avg price, current value, and P&L. */
export function getShareTotals(share: ShareHolding) {
  const avgValue =
    share.totalInvestment ||
    calculateTotalInvestment(
      share.qty,
      share.purchasePrice,
      share.brokerageCharges,
      share.otherCharges
    )
  const avgPrice = share.qty > 0 ? avgValue / share.qty : 0
  const effectiveCurrentPrice = share.currentPrice ?? share.purchasePrice
  const currentValue = share.qty * effectiveCurrentPrice
  const pnl = currentValue - avgValue
  const pnlPercent = avgValue > 0 ? (pnl / avgValue) * 100 : 0
  return { avgValue, avgPrice, currentValue, effectiveCurrentPrice, pnl, pnlPercent }
}

/** Builds default form values for adding or editing a share holding. */
export function toShareFormValues(
  share?: ShareHolding | null
): DefaultValues<ShareFormInput> {
  if (share) {
    return {
      scriptName: share.scriptName,
      exchange: share.exchange,
      qty: share.qty,
      purchasePrice: share.purchasePrice,
      purchaseDate: share.purchaseDate,
      brokerageCharges: share.brokerageCharges,
      otherCharges: share.otherCharges,
      brokerName: share.brokerName,
      dematAccount: share.dematAccount,
      investmentType: share.investmentType ?? "",
      portfolioCategory: share.portfolioCategory ?? "",
      notes: share.notes,
    }
  }

  return {
    scriptName: "",
    exchange: "NSE",
    qty: undefined,
    purchasePrice: undefined,
    purchaseDate: getTodayIsoDate(),
    brokerageCharges: 0,
    otherCharges: 0,
    brokerName: "",
    dematAccount: "",
    investmentType: "",
    portfolioCategory: "",
    notes: "",
  }
}

/** Normalizes validated share form values into a Firestore document payload. */
export function buildSharePayload(
  input: ShareFormInput,
  existingCurrentPrice: number | null = null
) {
  const totalInvestment = calculateTotalInvestment(
    input.qty,
    input.purchasePrice,
    input.brokerageCharges,
    input.otherCharges
  )
  return {
    scriptName: input.scriptName.trim(),
    exchange: input.exchange,
    qty: input.qty,
    purchasePrice: input.purchasePrice,
    purchaseDate: input.purchaseDate,
    brokerageCharges: input.brokerageCharges,
    otherCharges: input.otherCharges,
    totalInvestment,
    brokerName: input.brokerName.trim(),
    dematAccount: input.dematAccount.trim(),
    investmentType: input.investmentType || null,
    portfolioCategory: input.portfolioCategory || null,
    notes: input.notes.trim(),
    currentPrice: existingCurrentPrice,
  }
}

/** Finds an existing holding matching stock name (case-insensitive) and exchange. */
export function findMatchingShare(
  shares: ShareHolding[],
  scriptName: string,
  exchange: ShareHolding["exchange"]
): ShareHolding | null {
  const normalized = scriptName.trim().toLowerCase()
  if (!normalized) return null
  return (
    shares.find(
      (share) =>
        share.scriptName.trim().toLowerCase() === normalized &&
        share.exchange === exchange
    ) ?? null
  )
}

/** Merges a new purchase lot into an existing holding with weighted average pricing. */
export function mergeShareLot(
  existing: ShareHolding,
  added: ShareFormInput
) {
  const existingTotal =
    existing.totalInvestment ||
    calculateTotalInvestment(
      existing.qty,
      existing.purchasePrice,
      existing.brokerageCharges,
      existing.otherCharges
    )
  const addedTotal = calculateTotalInvestment(
    added.qty,
    added.purchasePrice,
    added.brokerageCharges,
    added.otherCharges
  )
  const newQty = existing.qty + added.qty
  const newTotalInvestment = Number((existingTotal + addedTotal).toFixed(2))
  const newPurchasePrice = Number(
    (
      (existing.qty * existing.purchasePrice +
        added.qty * added.purchasePrice) /
      newQty
    ).toFixed(2)
  )
  const newAvgPrice = Number((newTotalInvestment / newQty).toFixed(2))

  return {
    scriptName: existing.scriptName,
    exchange: existing.exchange,
    qty: newQty,
    purchasePrice: newPurchasePrice,
    purchaseDate:
      added.purchaseDate > existing.purchaseDate
        ? added.purchaseDate
        : existing.purchaseDate,
    brokerageCharges: Number(
      (existing.brokerageCharges + added.brokerageCharges).toFixed(2)
    ),
    otherCharges: Number(
      (existing.otherCharges + added.otherCharges).toFixed(2)
    ),
    totalInvestment: newTotalInvestment,
    brokerName: added.brokerName.trim() || existing.brokerName,
    dematAccount: added.dematAccount.trim() || existing.dematAccount,
    investmentType: added.investmentType || existing.investmentType,
    portfolioCategory: added.portfolioCategory || existing.portfolioCategory,
    notes: added.notes.trim() || existing.notes,
    currentPrice: existing.currentPrice,
    avgPrice: newAvgPrice,
  }
}

/** Applies search, profit/loss filter, and sort order to a share list. */
export function filterAndSortShares(
  rows: ShareHolding[],
  search: string,
  filters: SharePnlFilter[],
  sort: string
): ShareHolding[] {
  const query = search.trim().toLowerCase()
  const filtered = rows.filter((share) => {
    const { pnl } = getShareTotals(share)
    const tag: SharePnlFilter = pnl >= 0 ? "profit" : "loss"
    const matchesFilter = filters.length === 0 || filters.includes(tag)
    const matchesQuery =
      !query ||
      share.scriptName.toLowerCase().includes(query) ||
      share.exchange.toLowerCase().includes(query) ||
      share.brokerName.toLowerCase().includes(query)
    return matchesFilter && matchesQuery
  })

  if (sort === "current_desc") {
    return [...filtered].sort(
      (a, b) => getShareTotals(b).currentValue - getShareTotals(a).currentValue
    )
  }
  if (sort === "pnl_desc") {
    return [...filtered].sort(
      (a, b) => getShareTotals(b).pnl - getShareTotals(a).pnl
    )
  }
  if (sort === "pnl_asc") {
    return [...filtered].sort(
      (a, b) => getShareTotals(a).pnl - getShareTotals(b).pnl
    )
  }
  return filtered
}
