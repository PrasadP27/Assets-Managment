import type { ShareHolding } from "./types"

const SAMPLE_SHARES: ShareHolding[] = [
  {
    id: "sh-1",
    symbol: "TCS",
    scriptName: "Tata Consultancy Services",
    exchange: "NSE",
    qty: 25,
    avgPrice: 3680,
    currentPrice: 4120,
  },
  {
    id: "sh-2",
    symbol: "RELIANCE",
    scriptName: "Reliance Industries",
    exchange: "NSE",
    qty: 40,
    avgPrice: 1290,
    currentPrice: 1385,
  },
  {
    id: "sh-3",
    symbol: "HDFCBANK",
    scriptName: "HDFC Bank",
    exchange: "NSE",
    qty: 55,
    avgPrice: 1690,
    currentPrice: 1625,
  },
  {
    id: "sh-4",
    symbol: "INFY",
    scriptName: "Infosys",
    exchange: "NSE",
    qty: 50,
    avgPrice: 1480,
    currentPrice: 1795,
  },
  {
    id: "sh-5",
    symbol: "ICICIBANK",
    scriptName: "ICICI Bank",
    exchange: "NSE",
    qty: 60,
    avgPrice: 1090,
    currentPrice: 1265,
  },
  {
    id: "sh-6",
    symbol: "ITC",
    scriptName: "ITC Limited",
    exchange: "NSE",
    qty: 120,
    avgPrice: 415,
    currentPrice: 468,
  },
  {
    id: "sh-7",
    symbol: "WIPRO",
    scriptName: "Wipro",
    exchange: "NSE",
    qty: 150,
    avgPrice: 318,
    currentPrice: 289,
  },
  {
    id: "sh-8",
    symbol: "LT",
    scriptName: "Larsen & Toubro",
    exchange: "NSE",
    qty: 18,
    avgPrice: 3240,
    currentPrice: 3580,
  },
  {
    id: "sh-9",
    symbol: "BHARTIARTL",
    scriptName: "Bharti Airtel",
    exchange: "NSE",
    qty: 35,
    avgPrice: 1210,
    currentPrice: 1590,
  },
  {
    id: "sh-10",
    symbol: "TATAMOTORS",
    scriptName: "Tata Motors",
    exchange: "NSE",
    qty: 70,
    avgPrice: 920,
    currentPrice: 815,
  },
  {
    id: "sh-11",
    symbol: "SUNPHARMA",
    scriptName: "Sun Pharmaceutical",
    exchange: "NSE",
    qty: 28,
    avgPrice: 1460,
    currentPrice: 1745,
  },
  {
    id: "sh-12",
    symbol: "AXISBANK",
    scriptName: "Axis Bank",
    exchange: "BSE",
    qty: 45,
    avgPrice: 1185,
    currentPrice: 1140,
  },
]

/** Fetches share holdings for a user (shortcut: uses sample data until Firestore rules are added). */
export async function fetchShares(uid: string): Promise<ShareHolding[]> {
  if (!uid) return []
  await Promise.resolve()
  return SAMPLE_SHARES
}
