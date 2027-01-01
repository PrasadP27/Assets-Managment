import {
  buildQuoteKey,
  type StockPriceProvider,
  type StockQuote,
  type StockQuoteRequest,
} from "./types"

export const MARKET_OPEN_TTL_MS = 60 * 60_000
const IST_OFFSET_MS = 330 * 60_000
const MARKET_OPEN_MINUTES = 9 * 60 + 15
const MARKET_CLOSE_MINUTES = 15 * 60 + 30
const MAX_CACHE_ENTRIES = 200

interface CacheEntry {
  quote: StockQuote
  fetchedAtMs: number
}

interface MarketCacheState {
  quotes: Map<string, CacheEntry>
  inFlight: Map<string, Promise<StockQuote | null>>
}

const globalForMarketCache = globalThis as typeof globalThis & {
  __assetFlowMarketCache?: MarketCacheState
}

/** Returns the process-wide market quote cache (preserved across dev HMR). */
function getCacheState(): MarketCacheState {
  if (!globalForMarketCache.__assetFlowMarketCache) {
    globalForMarketCache.__assetFlowMarketCache = {
      quotes: new Map<string, CacheEntry>(),
      inFlight: new Map<string, Promise<StockQuote | null>>(),
    }
  }
  return globalForMarketCache.__assetFlowMarketCache
}

/** Stores a quote in the bounded Map cache, evicting the oldest entry if full. */
function writeCacheEntry(cache: Map<string, CacheEntry>, quote: StockQuote, nowMs: number): void {
  if (cache.has(quote.key)) cache.delete(quote.key)
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value
    if (oldestKey !== undefined) cache.delete(oldestKey)
  }
  cache.set(quote.key, { quote, fetchedAtMs: nowMs })
}

/** Returns a Date shifted to IST so UTC getters reflect local Indian wall-clock time. */
function toIstWallClock(timestampMs: number): Date {
  return new Date(timestampMs + IST_OFFSET_MS)
}

/** Returns true during regular NSE/BSE trading hours (Mon–Fri, 09:15–15:30 IST). */
export function isNseMarketOpen(nowMs: number = Date.now()): boolean {
  const ist = toIstWallClock(nowMs)
  const day = ist.getUTCDay()
  if (day === 0 || day === 6) return false
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes()
  return minutes >= MARKET_OPEN_MINUTES && minutes < MARKET_CLOSE_MINUTES
}

/** Returns the epoch ms of the most recent weekday 15:30 IST market close at or before `nowMs`. */
export function getLastMarketCloseMs(nowMs: number = Date.now()): number {
  const ist = toIstWallClock(nowMs)
  const cursor = new Date(
    Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate())
  )
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes()
  const day = cursor.getUTCDay()

  if (day >= 1 && day <= 5 && minutes >= MARKET_CLOSE_MINUTES) {
    return Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate(), 15, 30) - IST_OFFSET_MS
  }

  cursor.setUTCDate(cursor.getUTCDate() - 1)
  while (cursor.getUTCDay() === 0 || cursor.getUTCDay() === 6) {
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }
  return Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate(), 15, 30) - IST_OFFSET_MS
}

/** Returns true if a cached quote is fresh for the current IST market session. */
export function isCacheEntryFresh(fetchedAtMs: number, nowMs: number = Date.now()): boolean {
  if (isNseMarketOpen(nowMs)) {
    return nowMs - fetchedAtMs < MARKET_OPEN_TTL_MS
  }
  return fetchedAtMs >= getLastMarketCloseMs(nowMs)
}

/** Clears the in-memory market quote cache (intended for tests). */
export function clearMarketCache(): void {
  const state = getCacheState()
  state.quotes.clear()
  state.inFlight.clear()
}

export interface CachedQuoteBatchResult {
  quotes: Record<string, StockQuote>
  updatedAt: string | null
  failedKeys: string[]
  rateLimited: boolean
}

/** Serves fresh cached quotes and coalesces upstream provider calls for misses or forced refreshes. */
export async function getCachedOrFetchQuotes(
  requests: StockQuoteRequest[],
  provider: StockPriceProvider,
  force = false,
  nowMs: number = Date.now()
): Promise<CachedQuoteBatchResult> {
  const state = getCacheState()
  const deduped = new Map<string, StockQuoteRequest>()
  for (const request of requests) {
    const key = buildQuoteKey(request.exchange, request.scriptName, request.symbol)
    if (!deduped.has(key)) deduped.set(key, request)
  }

  const quotes: Record<string, StockQuote> = {}
  const failedKeySet = new Set<string>()
  const awaitingInFlight: Array<[string, Promise<StockQuote | null>]> = []
  const toFetch: Array<{ key: string; request: StockQuoteRequest }> = []
  let rateLimited = false

  for (const [key, request] of deduped) {
    const cached = state.quotes.get(key)
    if (!force && cached && isCacheEntryFresh(cached.fetchedAtMs, nowMs)) {
      quotes[key] = cached.quote
      continue
    }
    const existingFlight = state.inFlight.get(key)
    if (existingFlight) {
      awaitingInFlight.push([key, existingFlight])
      continue
    }
    toFetch.push({ key, request })
  }

  if (toFetch.length > 0) {
    const resolvers = new Map<string, (value: StockQuote | null) => void>()
    for (const item of toFetch) {
      const promise = new Promise<StockQuote | null>((resolve) => {
        resolvers.set(item.key, resolve)
      })
      state.inFlight.set(item.key, promise)
    }

    try {
      const result = await provider.getQuotes(toFetch.map((item) => item.request))
      rateLimited = result.rateLimited
      const fetchedByKey = new Map<string, StockQuote>()
      for (const quote of result.quotes) {
        fetchedByKey.set(quote.key, quote)
        writeCacheEntry(state.quotes, quote, nowMs)
        quotes[quote.key] = quote
      }
      for (const failedKey of result.failedKeys) {
        failedKeySet.add(failedKey)
        const stale = state.quotes.get(failedKey)
        if (stale) quotes[failedKey] = stale.quote
      }
      for (const item of toFetch) {
        resolvers.get(item.key)?.(fetchedByKey.get(item.key) ?? null)
      }
    } catch (error) {
      for (const item of toFetch) {
        failedKeySet.add(item.key)
        const stale = state.quotes.get(item.key)
        if (stale) quotes[item.key] = stale.quote
        resolvers.get(item.key)?.(null)
      }
      throw error
    } finally {
      for (const item of toFetch) {
        state.inFlight.delete(item.key)
      }
    }
  }

  for (const [key, promise] of awaitingInFlight) {
    const resolved = await promise
    if (resolved) {
      quotes[key] = resolved
    } else {
      const stale = state.quotes.get(key)
      if (stale) quotes[key] = stale.quote
      failedKeySet.add(key)
    }
  }

  let updatedAt: string | null = null
  for (const quote of Object.values(quotes)) {
    if (!updatedAt || quote.fetchedAt > updatedAt) updatedAt = quote.fetchedAt
  }

  return {
    quotes,
    updatedAt,
    failedKeys: Array.from(failedKeySet),
    rateLimited,
  }
}
