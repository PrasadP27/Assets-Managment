import { indianApiStockProvider } from "./indian-api-provider"
import { MarketDataConfigError, type StockPriceProvider } from "./types"

const PROVIDERS: Record<string, StockPriceProvider> = {
  indianapi: indianApiStockProvider,
}

/** Returns the active server-side StockPriceProvider selected by `STOCK_PRICE_PROVIDER`. */
export function getStockPriceProvider(): StockPriceProvider {
  const name = process.env.STOCK_PRICE_PROVIDER?.trim().toLowerCase() || "indianapi"
  const provider = PROVIDERS[name]
  if (!provider) {
    throw new MarketDataConfigError(
      `Unsupported STOCK_PRICE_PROVIDER "${name}". Registered providers: ${Object.keys(PROVIDERS).join(", ")}.`
    )
  }
  return provider
}
