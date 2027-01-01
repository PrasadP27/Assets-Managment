import { z } from "zod"
import type {
  MfInvestmentType,
  MfPlanType,
  MfSipFrequency,
  MfSipStatus,
} from "./types"

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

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

export const rdSchema = z
  .object({
    bankId: z.string().nullable().optional(),
    bankName: z
      .string()
      .trim()
      .max(100, "Bank name must be 100 characters or fewer"),
    depositAmount: z
      .number({ error: "Enter a valid amount" })
      .finite("Enter a valid amount")
      .positive("Amount must be greater than 0")
      .max(100_000_000, "Amount is too large"),
    interestRate: z
      .number({ error: "Enter a valid interest rate" })
      .finite("Enter a valid interest rate")
      .positive("Interest rate must be greater than 0")
      .max(50, "Interest rate must be 50% or lower"),
    period: z
      .number({ error: "Enter a valid period" })
      .int("Period must be a whole number")
      .min(1, "Period must be at least 1")
      .max(36500, "Period is too large"),
    periodUnit: z.enum(["days", "months", "years"]),
    startDate: z.string().regex(ISO_DATE_REGEX, "Select a valid start date"),
    endDate: z.string().regex(ISO_DATE_REGEX, "Select a valid end date"),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      })
    }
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
    bankId: z.string().nullable().optional(),
    bankName: z
      .string()
      .trim()
      .max(100, "Bank name must be 100 characters or fewer")
      .optional(),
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
    isActive: z.boolean(),
    investmentAmount: optionalPositive("investment amount", 1_000_000_000),
    investmentDate: z.string().nullable().optional(),
    purchaseNav: optionalPositive("purchase NAV", 10_000_000),
    unitsPurchased: optionalPositive("units purchased", 1_000_000_000),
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
    }
  })

export type RdFormInput = z.infer<typeof rdSchema>
export type MutualFundFormInput = z.infer<typeof mutualFundSchema>
