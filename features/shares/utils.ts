import type { DefaultValues } from "react-hook-form"
import { getTodayIsoDate } from "@/features/fds/utils"
import type { ShareFormInput } from "./schemas"
import type {
  ShareExchange,
  ShareHolding,
  SharePnlFilter,
  SharePricesResponse,
  StockCatalogEntry,
} from "./types"

/** Computes invested value, avg price, current value, and P&L (null when unpriced). */
export function getShareTotals(share: ShareHolding) {
  const avgValue = Number((share.qty * share.purchasePrice).toFixed(2))
  const avgPrice = share.qty > 0 ? avgValue / share.qty : 0
  const effectiveCurrentPrice =
    share.currentPrice !== null && share.currentPrice > 0
      ? share.currentPrice
      : null
  const currentValue =
    effectiveCurrentPrice !== null ? share.qty * effectiveCurrentPrice : null
  const pnl = currentValue !== null ? currentValue - avgValue : null
  const pnlPercent =
    pnl !== null && avgValue > 0 ? (pnl / avgValue) * 100 : null
  return {
    avgValue,
    avgPrice,
    currentValue,
    effectiveCurrentPrice,
    pnl,
    pnlPercent,
  }
}

/** Builds default form values for adding or editing a share holding. */
export function toShareFormValues(
  share?: ShareHolding | null
): DefaultValues<ShareFormInput> {
  if (share) {
    return {
      scriptName: share.scriptName,
      symbol: share.symbol ?? "",
      exchange: share.exchange,
      qty: share.qty,
      purchasePrice: share.purchasePrice,
      purchaseDate: share.purchaseDate,
      brokerId: share.brokerId ?? null,
      brokerName: share.brokerName,
      dematId: share.dematId ?? null,
      dematAccount: share.dematAccount,
      investmentType: share.investmentType ?? "",
      notes: share.notes,
    }
  }

  return {
    scriptName: "",
    symbol: "",
    exchange: "NSE",
    qty: undefined,
    purchasePrice: undefined,
    purchaseDate: getTodayIsoDate(),
    brokerId: null,
    brokerName: "",
    dematId: null,
    dematAccount: "",
    investmentType: "",
    notes: "",
  }
}

/** Normalizes validated share form values into a Firestore document payload. */
export function buildSharePayload(
  input: ShareFormInput,
  existingCurrentPrice: number | null = null
) {
  return {
    scriptName: input.scriptName.trim(),
    symbol: input.symbol.trim().toUpperCase(),
    exchange: input.exchange,
    qty: input.qty,
    purchasePrice: input.purchasePrice,
    purchaseDate: input.purchaseDate,
    brokerId: input.brokerId || null,
    brokerName: input.brokerName.trim(),
    dematId: input.dematId || null,
    dematAccount: input.dematAccount.trim(),
    investmentType: input.investmentType || null,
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
  const newQty = existing.qty + added.qty
  const newPurchasePrice = Number(
    (
      (existing.qty * existing.purchasePrice +
        added.qty * added.purchasePrice) /
      newQty
    ).toFixed(2)
  )

  const useAddedBroker = Boolean(added.brokerName.trim() || added.brokerId)

  return {
    scriptName: existing.scriptName,
    symbol: added.symbol.trim().toUpperCase() || existing.symbol || "",
    exchange: existing.exchange,
    qty: newQty,
    purchasePrice: newPurchasePrice,
    purchaseDate:
      added.purchaseDate > existing.purchaseDate
        ? added.purchaseDate
        : existing.purchaseDate,
    brokerId: useAddedBroker
      ? added.brokerId || null
      : (existing.brokerId ?? null),
    brokerName: useAddedBroker ? added.brokerName.trim() : existing.brokerName,
    dematId: useAddedBroker
      ? added.dematId || null
      : added.dematId || existing.dematId || null,
    dematAccount: useAddedBroker
      ? added.dematAccount.trim()
      : added.dematAccount.trim() || existing.dematAccount,
    investmentType: added.investmentType || existing.investmentType,
    notes: added.notes.trim() || existing.notes,
    currentPrice: existing.currentPrice,
    avgPrice: newPurchasePrice,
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
    const matchesFilter =
      filters.length === 0 ||
      (pnl !== null && filters.includes(pnl >= 0 ? "profit" : "loss"))
    const matchesQuery =
      !query ||
      share.scriptName.toLowerCase().includes(query) ||
      (share.symbol?.toLowerCase().includes(query) ?? false) ||
      share.exchange.toLowerCase().includes(query) ||
      share.brokerName.toLowerCase().includes(query)
    return matchesFilter && matchesQuery
  })

  if (sort === "current_desc") {
    return [...filtered].sort(
      (a, b) =>
        (getShareTotals(b).currentValue ?? -Infinity) -
        (getShareTotals(a).currentValue ?? -Infinity)
    )
  }
  if (sort === "pnl_desc") {
    return [...filtered].sort(
      (a, b) =>
        (getShareTotals(b).pnl ?? -Infinity) -
        (getShareTotals(a).pnl ?? -Infinity)
    )
  }
  if (sort === "pnl_asc") {
    return [...filtered].sort(
      (a, b) =>
        (getShareTotals(a).pnl ?? Infinity) -
        (getShareTotals(b).pnl ?? Infinity)
    )
  }
  return filtered
}

/** Merges refreshed quotes over previous quotes so failed lookups retain last known prices. */
export function mergeSharePrices(
  prev: SharePricesResponse | undefined,
  next: SharePricesResponse
): SharePricesResponse {
  const quotes = { ...(prev?.quotes ?? {}), ...next.quotes }
  const updatedAt = next.updatedAt ?? prev?.updatedAt ?? null
  return {
    quotes,
    updatedAt,
    failedKeys: next.failedKeys,
    rateLimited: next.rateLimited,
  }
}

/** Ranks up to `limit` local NSE/BSE catalog matches by symbol prefix, name prefix, then substring. */
export function filterStockCatalog(
  catalog: StockCatalogEntry[],
  search: string,
  exchange: ShareExchange,
  limit = 10
): StockCatalogEntry[] {
  const query = search.trim().toUpperCase()
  const scored: Array<{ entry: StockCatalogEntry; score: number }> = []

  for (const entry of catalog) {
    const code = (exchange === "NSE" ? entry.nse : entry.bse)?.toUpperCase()
    if (!code) continue
    if (!query) {
      scored.push({ entry, score: 3 })
      if (scored.length >= limit) break
      continue
    }

    const nameUpper = entry.name.toUpperCase()
    let score = -1
    if (code.startsWith(query)) score = 0
    else if (nameUpper.startsWith(query)) score = 1
    else if (code.includes(query) || nameUpper.includes(query)) score = 2

    if (score >= 0) scored.push({ entry, score })
  }

  return scored
    .sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map((item) => item.entry)
}
