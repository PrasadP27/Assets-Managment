import { z } from "zod"
import type { ShareExchange, ShareInvestmentType } from "./types"

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

export const EXCHANGE_OPTIONS: { value: ShareExchange; label: string }[] = [
  { value: "NSE", label: "NSE" },
  { value: "BSE", label: "BSE" },
]

export const INVESTMENT_TYPE_OPTIONS: {
  value: ShareInvestmentType
  label: string
}[] = [
  { value: "long_term", label: "Long-term" },
  { value: "short_term", label: "Short-term" },
  { value: "trading", label: "Trading" },
]

export const shareSchema = z.object({
  scriptName: z
    .string()
    .trim()
    .min(2, "Enter a stock name (at least 2 characters)")
    .max(100, "Stock name must be 100 characters or fewer"),
  symbol: z
    .string()
    .trim()
    .max(20, "Ticker symbol must be 20 characters or fewer"),
  exchange: z.enum(["NSE", "BSE"]),
  qty: z
    .number({ error: "Enter a valid quantity" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10_000_000, "Quantity is too large"),
  purchasePrice: z
    .number({ error: "Enter a valid purchase price" })
    .finite("Enter a valid purchase price")
    .min(0, "Purchase price cannot be negative")
    .max(10_000_000, "Purchase price is too large"),
  purchaseDate: z
    .string()
    .regex(ISO_DATE_REGEX, "Select a valid purchase date"),
  brokerId: z.string().nullable(),
  brokerName: z
    .string()
    .trim()
    .max(60, "Broker name must be 60 characters or fewer"),
  dematId: z.string().nullable(),
  dematAccount: z
    .string()
    .trim()
    .max(60, "Demat account must be 60 characters or fewer"),
  investmentType: z.enum(["", "long_term", "short_term", "trading"]),
  notes: z.string().trim().max(300, "Notes must be 300 characters or fewer"),
})

export type ShareFormInput = z.infer<typeof shareSchema>
