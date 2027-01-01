import type { StockQuote } from "@/lib/market-data/types"

export type SharePnlFilter = "profit" | "loss"
export type ShareExchange = "NSE" | "BSE"
export type ShareInvestmentType = "long_term" | "short_term" | "trading"

export interface StockCatalogEntry {
  name: string
  nse: string | null
  bse: string | null
}

export interface SharePricesResponse {
  quotes: Record<string, StockQuote>
  updatedAt: string | null
  failedKeys: string[]
  rateLimited: boolean
}

export interface ShareHolding {
  id: string
  scriptName: string
  symbol?: string
  exchange: ShareExchange
  qty: number
  purchasePrice: number
  purchaseDate: string
  brokerId?: string | null
  brokerName: string
  dematId?: string | null
  dematAccount: string
  investmentType: ShareInvestmentType | null
  notes: string
  currentPrice: number | null
  /** Legacy fields kept optional for existing Firestore share records. */
  brokerageCharges?: number
  otherCharges?: number
  totalInvestment?: number
  portfolioCategory?: string | null
  createdAt?: unknown
  updatedAt?: unknown
}
