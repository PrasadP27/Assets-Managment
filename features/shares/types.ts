export type SharePnlFilter = "profit" | "loss"
export type ShareExchange = "NSE" | "BSE"
export type ShareInvestmentType = "long_term" | "short_term" | "trading"
export type SharePortfolioCategory = "personal" | "family" | "other"

export interface ShareHolding {
  id: string
  scriptName: string
  exchange: ShareExchange
  qty: number
  purchasePrice: number
  purchaseDate: string
  brokerageCharges: number
  otherCharges: number
  totalInvestment: number
  brokerName: string
  dematAccount: string
  investmentType: ShareInvestmentType | null
  portfolioCategory: SharePortfolioCategory | null
  notes: string
  currentPrice: number | null
  createdAt?: unknown
  updatedAt?: unknown
}
