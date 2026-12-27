import { z } from "zod"
import type {
  ShareExchange,
  ShareInvestmentType,
  SharePortfolioCategory,
} from "./types"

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

export const PORTFOLIO_CATEGORY_OPTIONS: {
  value: SharePortfolioCategory
  label: string
}[] = [
  { value: "personal", label: "Personal" },
  { value: "family", label: "Family" },
  { value: "other", label: "Other" },
]

export const shareSchema = z.object({
  scriptName: z
    .string()
    .trim()
    .min(2, "Enter a stock name (at least 2 characters)")
    .max(100, "Stock name must be 100 characters or fewer"),
  exchange: z.enum(["NSE", "BSE"]),
  qty: z
    .number({ error: "Enter a valid quantity" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10_000_000, "Quantity is too large"),
  purchasePrice: z
    .number({ error: "Enter a valid purchase price" })
    .finite("Enter a valid purchase price")
    .positive("Purchase price must be greater than 0")
    .max(10_000_000, "Purchase price is too large"),
  purchaseDate: z
    .string()
    .regex(ISO_DATE_REGEX, "Select a valid purchase date"),
  brokerageCharges: z
    .number({ error: "Enter a valid brokerage amount" })
    .finite("Enter a valid brokerage amount")
    .min(0, "Brokerage charges cannot be negative")
    .max(1_000_000, "Brokerage charges are too large"),
  otherCharges: z
    .number({ error: "Enter a valid charges amount" })
    .finite("Enter a valid charges amount")
    .min(0, "Other charges cannot be negative")
    .max(1_000_000, "Other charges are too large"),
  brokerName: z
    .string()
    .trim()
    .max(60, "Broker name must be 60 characters or fewer"),
  dematAccount: z
    .string()
    .trim()
    .max(60, "Demat account must be 60 characters or fewer"),
  investmentType: z.enum(["", "long_term", "short_term", "trading"]),
  portfolioCategory: z.enum(["", "personal", "family", "other"]),
  notes: z.string().trim().max(300, "Notes must be 300 characters or fewer"),
})

export type ShareFormInput = z.infer<typeof shareSchema>
