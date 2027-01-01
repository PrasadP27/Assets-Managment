import { z } from "zod"
import type {
  IncomeAssetStatus,
  IncomeAssetType,
  IncomeFrequency,
  IncomeMode,
  IncomeScheduleTiming,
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

/** Returns frequency-aware dropdown options for when rent is due. */
export function getIncomeTimingOptions(frequency: IncomeFrequency): {
  value: IncomeScheduleTiming
  label: string
}[] {
  const period =
    frequency === "monthly"
      ? "month"
      : frequency === "quarterly"
        ? "quarter"
        : frequency === "half_yearly"
          ? "half-year"
          : "year"
  return [
    { value: "start", label: `Start of ${period}` },
    { value: "mid", label: `Mid of ${period}` },
    { value: "end", label: `End of ${period}` },
    { value: "custom", label: "Custom" },
  ]
}

export const INCOME_STATUS_OPTIONS: {
  value: IncomeAssetStatus
  label: string
}[] = [
  { value: "on_rent", label: "On rent" },
  { value: "empty", label: "Empty" },
]

export const jointHolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter joint holder name")
    .max(80, "Holder name must be 80 characters or fewer"),
  sharePercent: z
    .number({ error: "Enter holder share %" })
    .finite("Enter holder share %")
    .positive("Holder share % must be greater than 0")
    .max(100, "Owner share % cannot exceed 100"),
})

const nullableNonNegative = (label: string, max: number) =>
  z
    .number({ error: `Enter a valid ${label}` })
    .finite(`Enter a valid ${label}`)
    .min(0, `${label} cannot be negative`)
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
    recurringIncome: nullableNonNegative("recurring income", 100_000_000),
    incomeTiming: z.enum(["start", "mid", "end", "custom"]).nullable().optional(),
    incomeDay: z
      .number({ error: "Enter rent day (1–31)" })
      .int("Rent day must be a whole number")
      .min(1, "Rent day must be between 1 and 31")
      .max(31, "Rent day must be between 1 and 31")
      .nullable()
      .optional(),
    frequency: z
      .enum(["monthly", "quarterly", "half_yearly", "yearly"])
      .nullable()
      .optional(),
    lumpSumAmount: nullableNonNegative("lump sum amount", 1_000_000_000),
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
    depositTaken: z
      .number({ error: "Enter a valid deposit amount" })
      .finite("Enter a valid deposit amount")
      .min(0, "Deposit cannot be negative")
      .max(1_000_000_000, "Deposit is too large"),
  })
  .superRefine((data, ctx) => {
    if (data.ownershipType === "joint") {
      if (data.jointHolders.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["jointHolders"],
          message: "Add at least one owner",
        })
      } else {
        const jointSum = Number(
          data.jointHolders
            .reduce((sum, holder) => sum + holder.sharePercent, 0)
            .toFixed(2)
        )
        if (Math.abs(jointSum - 100) > 0.01) {
          ctx.addIssue({
            code: "custom",
            path: ["jointHolders"],
            message: `Owner shares must add up to 100% (currently ${jointSum}%)`,
          })
        }
      }
    }

    if (data.isOnRent) {
      if (data.incomeMode === "recurring") {
        if (
          data.recurringIncome === null ||
          data.recurringIncome === undefined
        ) {
          ctx.addIssue({
            code: "custom",
            path: ["recurringIncome"],
            message: "Enter repeating income amount (0 or more)",
          })
        }
        if (!data.frequency) {
          ctx.addIssue({
            code: "custom",
            path: ["frequency"],
            message: "Select rent duration",
          })
        }
        const timing = data.incomeTiming ?? "custom"
        if (timing === "custom" && !data.incomeDay) {
          ctx.addIssue({
            code: "custom",
            path: ["incomeDay"],
            message: "Enter rent day (1–31)",
          })
        }
      } else if (data.incomeMode === "lump_sum") {
        if (data.lumpSumAmount === null || data.lumpSumAmount === undefined) {
          ctx.addIssue({
            code: "custom",
            path: ["lumpSumAmount"],
            message: "Enter single-payment amount (0 or more)",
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
    }
  })

export type OtherIncomeFormInput = z.infer<typeof otherIncomeSchema>
