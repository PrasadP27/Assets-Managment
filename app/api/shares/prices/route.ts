import { getStockPriceProvider } from "@/lib/market-data";
import { getCachedOrFetchQuotes } from "@/lib/market-data/cache";
import { MarketDataConfigError } from "@/lib/market-data/types";
import { NextResponse } from "next/server";
import { z } from "zod";

const priceRequestSchema = z.object({
  force: z.boolean().optional().default(false),
  requests: z
    .array(
      z.object({
        exchange: z.enum(["NSE", "BSE"]),
        scriptName: z.string().trim().min(1).max(100),
        symbol: z.string().trim().max(20).optional(),
      }),
    )
    .max(25),
});

/** Fetches cached or fresh equity quotes using the active StockPriceProvider. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = priceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid price request payload" },
      { status: 400 },
    );
  }

  if (parsed.data.requests.length === 0) {
    return NextResponse.json({
      quotes: {},
      updatedAt: null,
      failedKeys: [],
      rateLimited: false,
    });
  }

  try {
    const provider = getStockPriceProvider();
    const result = await getCachedOrFetchQuotes(
      parsed.data.requests,
      provider,
      parsed.data.force,
    );
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof MarketDataConfigError) {
      return NextResponse.json(
        { error: "Stock price service is unavailable" },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Could not fetch stock prices" },
      { status: 502 },
    );
  }
}
