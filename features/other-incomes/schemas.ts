import { z } from "zod"
import type {
  IncomeAssetType,
  IncomeEntryStatus,
  IncomeFrequency,
  IncomeMode,
  OwnershipType,
} from "./types"

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/

export const INCOME_TYPE_OPTIONS: { value: IncomeAssetType; label: string }[] = [
  { value: "property", label: "Property" },
  { value: "shop", label: "Shop" },
  { value: "land", label: "Land" },
  { value: "other", label: "Other" },
]

export const INCOME_TYPE_LABELS: Record<IncomeAssetType, string> = {
  property: "Property",
  shop: "Shop",
  land: "Land",
  other: "Other",
}

export const OWNERSHIP_OPTIONS: { value: OwnershipType; label: string }[] = [
  { value: "single", label: "Single" },
  { value: "joint", label: "Joint" },
]

export const INCOME_MODE_OPTIONS: { value: Exclude<IncomeMode, "none">; label: string }[] = [
  { value: "recurring", label: "Repeating" },
  { value: "lump_sum", label: "Single payment" },
]

export const INCOME_FREQUENCY_OPTIONS: {
  value: IncomeFrequency
  label: string
}[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "half_yearly", label: "Half-yearly" },
  { value: "yearly", label: "Yearly" },
]

export const INCOME_FREQUENCY_LABELS: Record<IncomeFrequency, string> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  half_yearly: "Half-yearly",
  yearly: "Yearly",
}

export const ENTRY_STATUS_OPTIONS: {
  value: IncomeEntryStatus
  label: string
}[] = [
  { value: "received", label: "Received" },
  { value: "pending", label: "Pending" },
  { value: "empty", label: "Empty" },
]

export const jointHolderSchema = z.object({
  memberId: z.string().nullable().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Enter joint holder name")
    .max(80, "Holder name must be 80 characters or fewer"),
  sharePercent: z
    .number({ error: "Enter holder share %" })
    .finite("Enter holder share %")
    .positive("Holder share % must be greater than 0")
    .max(99.99, "Holder share % must be below 100"),
})

const nullablePositive = (label: string, max: number) =>
  z
    .number({ error: `Enter a valid ${label}` })
    .finite(`Enter a valid ${label}`)
    .positive(`${label} must be greater than 0`)
    .max(max, `${label} is too large`)
    .nullable()
    .optional()

export const otherIncomeSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter an asset name (at least 2 characters)")
      .max(100, "Asset name must be 100 characters or fewer"),
    type: z.enum(["property", "shop", "land", "other"]),
    address: z
      .string()
      .trim()
      .max(200, "Address must be 200 characters or fewer"),
    isOnRent: z.boolean(),
    hasIncome: z.boolean(),
    incomeMode: z.enum(["none", "recurring", "lump_sum"]),
    ownershipType: z.enum(["single", "joint"]),
    mySharePercent: z
      .number({ error: "Enter your share %" })
      .finite("Enter your share %")
      .positive("Your share % must be greater than 0")
      .max(100, "Your share % cannot exceed 100"),
    jointHolders: z.array(jointHolderSchema).max(10, "Maximum 10 joint holders"),
    recurringIncome: nullablePositive("recurring income", 100_000_000),
    incomeDay: z
      .number({ error: "Enter repeating day (1–31)" })
      .int("Repeating day must be a whole number")
      .min(1, "Repeating day must be between 1 and 31")
      .max(31, "Repeating day must be between 1 and 31")
      .nullable()
      .optional(),
    frequency: z
      .enum(["monthly", "quarterly", "half_yearly", "yearly"])
      .nullable()
      .optional(),
    lumpSumAmount: nullablePositive("lump sum amount", 1_000_000_000),
    lumpSumDate: z.string().nullable().optional(),
    agreementMade: z.boolean(),
    agreementStartDate: z.string().nullable().optional(),
    agreementPeriodMonths: z
      .number({ error: "Enter agreement period (months)" })
      .int("Agreement period must be a whole number")
      .min(1, "Agreement period must be at least 1 month")
      .max(600, "Agreement period must be 600 months or fewer")
      .nullable()
      .optional(),
    remindAfterMonths: z
      .number({ error: "Enter reminder months" })
      .int("Reminder months must be a whole number")
      .min(1, "Reminder months must be at least 1")
      .max(600, "Reminder months must be 600 or fewer")
      .nullable()
      .optional(),
    depositTaken: z
      .number({ error: "Enter a valid deposit amount" })
      .finite("Enter a valid deposit amount")
      .min(0, "Deposit cannot be negative")
      .max(1_000_000_000, "Deposit is too large"),
  })
  .superRefine((data, ctx) => {
    if (data.ownershipType === "single") {
      if (data.mySharePercent !== 100) {
        ctx.addIssue({
          code: "custom",
          path: ["mySharePercent"],
          message: "Your share must be 100% for single ownership",
        })
      }
    } else if (data.jointHolders.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["jointHolders"],
        message: "Add at least one joint holder",
      })
    } else {
      const jointSum = data.jointHolders.reduce(
        (sum, holder) => sum + holder.sharePercent,
        0
      )
      const total = Number((data.mySharePercent + jointSum).toFixed(2))
      if (Math.abs(total - 100) > 0.01) {
        ctx.addIssue({
          code: "custom",
          path: ["mySharePercent"],
          message: `Ownership shares must add up to 100% (currently ${total}%)`,
        })
      }
    }

    if (data.isOnRent && data.hasIncome) {
      if (data.incomeMode === "recurring") {
        if (!data.recurringIncome) {
          ctx.addIssue({
            code: "custom",
            path: ["recurringIncome"],
            message: "Enter repeating income amount",
          })
        }
        if (!data.incomeDay) {
          ctx.addIssue({
            code: "custom",
            path: ["incomeDay"],
            message: "Enter repeating day (1–31)",
          })
        }
        if (!data.frequency) {
          ctx.addIssue({
            code: "custom",
            path: ["frequency"],
            message: "Select repeat frequency",
          })
        }
      } else if (data.incomeMode === "lump_sum") {
        if (!data.lumpSumAmount) {
          ctx.addIssue({
            code: "custom",
            path: ["lumpSumAmount"],
            message: "Enter single-payment amount",
          })
        }
        if (data.lumpSumDate && !ISO_DATE_REGEX.test(data.lumpSumDate)) {
          ctx.addIssue({
            code: "custom",
            path: ["lumpSumDate"],
            message: "Select a valid payment date",
          })
        }
      } else {
        ctx.addIssue({
          code: "custom",
          path: ["incomeMode"],
          message: "Select repeating or single payment",
        })
      }
    }

    if (data.agreementMade) {
      if (!data.agreementStartDate || !ISO_DATE_REGEX.test(data.agreementStartDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["agreementStartDate"],
          message: "Select agreement start date",
        })
      }
      if (!data.agreementPeriodMonths) {
        ctx.addIssue({
          code: "custom",
          path: ["agreementPeriodMonths"],
          message: "Enter agreement period in months",
        })
      }
      if (
        data.remindAfterMonths &&
        data.agreementPeriodMonths &&
        data.remindAfterMonths > data.agreementPeriodMonths
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["remindAfterMonths"],
          message: "Reminder months cannot exceed agreement period",
        })
      }
    }
  })

export const incomeEntrySchema = z
  .object({
    date: z.string().regex(ISO_DATE_REGEX, "Select a valid date"),
    status: z.enum(["received", "pending", "empty"]),
    grossAmount: z
      .number({ error: "Enter a valid amount" })
      .finite("Enter a valid amount")
      .min(0, "Amount cannot be negative")
      .max(100_000_000, "Amount is too large")
      .optional(),
    updateRecurringRate: z.boolean().optional(),
    notes: z.string().trim().max(300, "Notes must be 300 characters or fewer"),
  })
  .superRefine((data, ctx) => {
    if (data.status !== "empty" && (!data.grossAmount || data.grossAmount <= 0)) {
      ctx.addIssue({
        code: "custom",
        path: ["grossAmount"],
        message: "Enter an amount greater than 0",
      })
    }
  })

export type OtherIncomeFormInput = z.infer<typeof otherIncomeSchema>
export type IncomeEntryFormInput = z.infer<typeof incomeEntrySchema>
