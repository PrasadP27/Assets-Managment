import { z } from "zod"
import type {
  MfInvestmentType,
  MfPlanType,
  MfSipFrequency,
  MfSipStatus,
  MfTransactionType,
  RdFrequency,
} from "./types"

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

export const RD_FREQUENCY_OPTIONS: { value: RdFrequency; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "half_yearly", label: "Half-yearly" },
  { value: "yearly", label: "Yearly" },
]

export const RD_FREQUENCY_LABELS: Record<RdFrequency, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  half_yearly: "Half-yearly",
  yearly: "Yearly",
}

export const MF_PLAN_OPTIONS: { value: MfPlanType; label: string }[] = [
  { value: "direct", label: "Direct" },
  { value: "regular", label: "Regular" },
]

export const MF_TYPE_OPTIONS: { value: MfInvestmentType; label: string }[] = [
  { value: "sip", label: "SIP" },
  { value: "lump_sum", label: "Lump sum" },
]

export const MF_SIP_FREQUENCY_OPTIONS: {
  value: MfSipFrequency
  label: string
}[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
]

export const MF_SIP_FREQUENCY_LABELS: Record<MfSipFrequency, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
}

export const MF_STATUS_OPTIONS: { value: MfSipStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
]

export const MF_TX_TYPE_OPTIONS: {
  value: MfTransactionType
  label: string
}[] = [
  { value: "purchase", label: "Purchase" },
  { value: "additional_purchase", label: "Additional purchase" },
  { value: "redemption", label: "Redemption" },
]

export const MF_TX_TYPE_LABELS: Record<MfTransactionType, string> = {
  purchase: "Purchase",
  additional_purchase: "Additional purchase",
  redemption: "Redemption",
}

export const rdSchema = z
  .object({
    bankId: z.string().nullable().optional(),
    bankName: z
      .string()
      .trim()
      .min(2, "Enter a bank name (at least 2 characters)")
      .max(100, "Bank name must be 100 characters or fewer"),
    depositAmount: z
      .number({ error: "Enter a valid deposit amount" })
      .finite("Enter a valid deposit amount")
      .positive("Deposit amount must be greater than 0")
      .max(100_000_000, "Deposit amount is too large"),
    interestRate: z
      .number({ error: "Enter a valid interest rate" })
      .finite("Enter a valid interest rate")
      .positive("Interest rate must be greater than 0")
      .max(50, "Interest rate must be 50% or lower"),
    startDate: z.string().regex(ISO_DATE_REGEX, "Select a valid start date"),
    maturityDate: z
      .string()
      .regex(ISO_DATE_REGEX, "Select a valid maturity date"),
    frequency: z.enum(["monthly", "quarterly", "half_yearly", "yearly"]),
    totalInstalments: z
      .number({ error: "Enter total instalments" })
      .int("Total instalments must be a whole number")
      .min(1, "Total instalments must be at least 1")
      .max(600, "Total instalments must be 600 or fewer"),
    paidInstalments: z
      .number({ error: "Enter paid instalments" })
      .int("Paid instalments must be a whole number")
      .min(0, "Paid instalments cannot be negative")
      .max(600, "Paid instalments must be 600 or fewer"),
  })
  .superRefine((data, ctx) => {
    if (data.maturityDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["maturityDate"],
        message: "Maturity date cannot be before start date",
      })
    }
    if (data.paidInstalments > data.totalInstalments) {
      ctx.addIssue({
        code: "custom",
        path: ["paidInstalments"],
        message: "Paid instalments cannot exceed total instalments",
      })
    }
  })

export const mfTransactionSchema = z.object({
  type: z.enum(["purchase", "additional_purchase", "redemption"]),
  date: z.string().regex(ISO_DATE_REGEX, "Select a valid transaction date"),
  amount: z
    .number({ error: "Enter a valid transaction amount" })
    .finite("Enter a valid transaction amount")
    .positive("Transaction amount must be greater than 0")
    .max(1_000_000_000, "Transaction amount is too large"),
  nav: z
    .number({ error: "Enter a valid NAV" })
    .finite("Enter a valid NAV")
    .positive("NAV must be greater than 0")
    .max(10_000_000, "NAV is too large"),
  units: z
    .number({ error: "Enter valid units" })
    .finite("Enter valid units")
    .positive("Units must be greater than 0")
    .max(1_000_000_000, "Units value is too large"),
  reference: z
    .string()
    .trim()
    .max(80, "Reference must be 80 characters or fewer"),
  notes: z.string().trim().max(300, "Notes must be 300 characters or fewer"),
})

const optionalPositive = (label: string, max: number) =>
  z
    .number({ error: `Enter a valid ${label}` })
    .finite(`Enter a valid ${label}`)
    .positive(`${label} must be greater than 0`)
    .max(max, `${label} is too large`)
    .nullable()
    .optional()

export const mutualFundSchema = z
  .object({
    fundName: z
      .string()
      .trim()
      .min(2, "Enter a fund name (at least 2 characters)")
      .max(120, "Fund name must be 120 characters or fewer"),
    planType: z.enum(["direct", "regular"]),
    folioNumber: z
      .string()
      .trim()
      .max(60, "Folio number must be 60 characters or fewer"),
    investmentType: z.enum(["sip", "lump_sum"]),
    sipAmount: optionalPositive("SIP amount", 100_000_000),
    frequency: z
      .enum(["daily", "weekly", "monthly", "quarterly"])
      .nullable()
      .optional(),
    startDate: z.string().nullable().optional(),
    endDate: z.string().nullable().optional(),
    installmentDay: z
      .number({ error: "Enter installment day (1–31)" })
      .int("Installment day must be a whole number")
      .min(1, "Installment day must be between 1 and 31")
      .max(31, "Installment day must be between 1 and 31")
      .nullable()
      .optional(),
    status: z.enum(["active", "paused", "completed"]).nullable().optional(),
    investmentAmount: optionalPositive("investment amount", 1_000_000_000),
    investmentDate: z.string().nullable().optional(),
    purchaseNav: optionalPositive("purchase NAV", 10_000_000),
    unitsPurchased: optionalPositive("units purchased", 1_000_000_000),
    logInitialTx: z.boolean().optional(),
    txType: z
      .enum(["purchase", "additional_purchase", "redemption"])
      .optional(),
    txDate: z.string().optional(),
    txAmount: z.number().finite().positive().max(1_000_000_000).optional(),
    txNav: z.number().finite().positive().max(10_000_000).optional(),
    txUnits: z.number().finite().positive().max(1_000_000_000).optional(),
    txReference: z.string().trim().max(80).optional(),
    txNotes: z.string().trim().max(300).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.investmentType === "sip") {
      if (!data.sipAmount) {
        ctx.addIssue({
          code: "custom",
          path: ["sipAmount"],
          message: "Enter a SIP amount",
        })
      }
      if (!data.frequency) {
        ctx.addIssue({
          code: "custom",
          path: ["frequency"],
          message: "Select a SIP frequency",
        })
      }
      if (!data.startDate || !ISO_DATE_REGEX.test(data.startDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["startDate"],
          message: "Select a valid SIP start date",
        })
      }
      if (data.endDate) {
        if (!ISO_DATE_REGEX.test(data.endDate)) {
          ctx.addIssue({
            code: "custom",
            path: ["endDate"],
            message: "Select a valid SIP end date",
          })
        } else if (data.startDate && data.endDate < data.startDate) {
          ctx.addIssue({
            code: "custom",
            path: ["endDate"],
            message: "End date cannot be before start date",
          })
        }
      }
      if (!data.installmentDay) {
        ctx.addIssue({
          code: "custom",
          path: ["installmentDay"],
          message: "Enter an installment day (1–31)",
        })
      }
      if (!data.status) {
        ctx.addIssue({
          code: "custom",
          path: ["status"],
          message: "Select a SIP status",
        })
      }
    } else {
      if (!data.investmentAmount) {
        ctx.addIssue({
          code: "custom",
          path: ["investmentAmount"],
          message: "Enter an investment amount",
        })
      }
      if (!data.investmentDate || !ISO_DATE_REGEX.test(data.investmentDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["investmentDate"],
          message: "Select a valid investment date",
        })
      }
      if (!data.purchaseNav) {
        ctx.addIssue({
          code: "custom",
          path: ["purchaseNav"],
          message: "Enter a purchase NAV",
        })
      }
      if (!data.unitsPurchased) {
        ctx.addIssue({
          code: "custom",
          path: ["unitsPurchased"],
          message: "Enter units purchased",
        })
      }
    }

    if (data.logInitialTx) {
      if (!data.txType) {
        ctx.addIssue({
          code: "custom",
          path: ["txType"],
          message: "Select a transaction type",
        })
      }
      if (!data.txDate || !ISO_DATE_REGEX.test(data.txDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["txDate"],
          message: "Select a valid transaction date",
        })
      }
      if (!data.txAmount) {
        ctx.addIssue({
          code: "custom",
          path: ["txAmount"],
          message: "Enter a transaction amount",
        })
      }
      if (!data.txNav) {
        ctx.addIssue({
          code: "custom",
          path: ["txNav"],
          message: "Enter a transaction NAV",
        })
      }
      if (!data.txUnits) {
        ctx.addIssue({
          code: "custom",
          path: ["txUnits"],
          message: "Enter transaction units",
        })
      }
    }
  })

export type RdFormInput = z.infer<typeof rdSchema>
export type MutualFundFormInput = z.infer<typeof mutualFundSchema>
export type MfTransactionFormInput = z.infer<typeof mfTransactionSchema>
