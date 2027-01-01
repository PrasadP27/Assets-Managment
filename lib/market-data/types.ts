export type MarketExchange = "NSE" | "BSE"

export interface StockQuoteRequest {
  exchange: MarketExchange
  scriptName: string
  symbol?: string
}

export interface StockQuote {
  key: string
  exchange: MarketExchange
  price: number
  fetchedAt: string
}

export interface ProviderBatchResult {
  quotes: StockQuote[]
  failedKeys: string[]
  rateLimited: boolean
}

export interface StockPriceProvider {
  readonly name: string
  getQuotes(requests: StockQuoteRequest[]): Promise<ProviderBatchResult>
}

export class MarketDataConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "MarketDataConfigError"
  }
}

/** Builds a normalized deduplication key (`NSE:INFY`) shared across client and server. */
export function buildQuoteKey(
  exchange: MarketExchange,
  scriptName: string,
  symbol?: string
): string {
  const query = (symbol?.trim() || scriptName.trim()).toUpperCase()
  return `${exchange}:${query}`
}
