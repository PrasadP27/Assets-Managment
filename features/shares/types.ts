export type SharePnlFilter = "profit" | "loss"

export interface ShareHolding {
  id: string
  symbol: string
  scriptName: string
  exchange: "NSE" | "BSE"
  qty: number
  avgPrice: number
  currentPrice: number
}
