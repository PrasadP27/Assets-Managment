import {
  MarketDataConfigError,
  buildQuoteKey,
  type ProviderBatchResult,
  type StockPriceProvider,
  type StockQuote,
  type StockQuoteRequest,
} from "./types"

const DEFAULT_BASE_URL = "https://stock.indianapi.in"
const REQUEST_TIMEOUT_MS = 8_000
const MAX_CONCURRENCY = 3

interface IndianApiStockResponse {
  currentPrice?: {
    NSE?: number | string | null
    BSE?: number | string | null
  } | null
}

type SingleQuoteResult =
  | { status: "ok"; quote: StockQuote }
  | { status: "rate_limited"; key: string }
  | { status: "failed"; key: string }

/** Reads IndianAPI server credentials and validates configuration. */
function readIndianApiConfig(): { apiKey: string; baseUrl: string } {
  const apiKey = process.env.INDIAN_API_KEY?.trim() ?? ""
  if (!apiKey) {
    throw new MarketDataConfigError(
      "INDIAN_API_KEY is not configured. Add it to .env.local and restart the server."
    )
  }
  const baseUrl = (process.env.INDIAN_API_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  )
  return { apiKey, baseUrl }
}

/** Fetches a single script price from IndianAPI without falling back across exchanges. */
async function fetchSingleQuote(
  request: StockQuoteRequest,
  config: { apiKey: string; baseUrl: string }
): Promise<SingleQuoteResult> {
  const key = buildQuoteKey(request.exchange, request.scriptName, request.symbol)
  const url = new URL(`${config.baseUrl}/stock`)
  const symbol = request.symbol?.trim()
  if (symbol) {
    url.searchParams.set("symbol", symbol)
  } else {
    url.searchParams.set("name", request.scriptName.trim())
  }

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "X-Api-Key": config.apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })

    if (response.status === 429) {
      return { status: "rate_limited", key }
    }
    if (!response.ok) {
      return { status: "failed", key }
    }

    const data = (await response.json()) as IndianApiStockResponse
    const rawPrice = data?.currentPrice?.[request.exchange]
    const price = Number(rawPrice)
    if (!Number.isFinite(price) || price <= 0) {
      return { status: "failed", key }
    }

    return {
      status: "ok",
      quote: {
        key,
        exchange: request.exchange,
        price,
        fetchedAt: new Date().toISOString(),
      },
    }
  } catch {
    return { status: "failed", key }
  }
}

/** StockPriceProvider backed by `indianapi.in` Free/Hobby single-quote `/stock` endpoint. */
export const indianApiStockProvider: StockPriceProvider = {
  name: "indianapi",

  async getQuotes(requests: StockQuoteRequest[]): Promise<ProviderBatchResult> {
    if (requests.length === 0) {
      return { quotes: [], failedKeys: [], rateLimited: false }
    }

    const config = readIndianApiConfig()
    const quotes: StockQuote[] = []
    const failedKeys: string[] = []
    let rateLimited = false
    let nextIndex = 0

    const runWorker = async () => {
      while (!rateLimited) {
        const currentIndex = nextIndex
        if (currentIndex >= requests.length) break
        nextIndex++

        const outcome = await fetchSingleQuote(requests[currentIndex], config)
        if (outcome.status === "ok") {
          quotes.push(outcome.quote)
        } else if (outcome.status === "rate_limited") {
          rateLimited = true
          failedKeys.push(outcome.key)
        } else {
          failedKeys.push(outcome.key)
        }
      }
    }

    const workerCount = Math.min(MAX_CONCURRENCY, requests.length)
    await Promise.all(Array.from({ length: workerCount }, () => runWorker()))

    // Record any requests skipped after a 429 so callers keep previous cached values.
    for (let i = nextIndex; i < requests.length; i++) {
      const skipped = requests[i]
      failedKeys.push(buildQuoteKey(skipped.exchange, skipped.scriptName, skipped.symbol))
    }

    return { quotes, failedKeys, rateLimited }
  },
}
