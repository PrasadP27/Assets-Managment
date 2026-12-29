import { z } from "zod";
import type {
  CompoundingFrequency,
  FdHolder,
  FdType,
  PayoutFrequency,
  RenewalInstruction,
  TenureUnit,
} from "./types";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const FD_TYPE_OPTIONS: { value: FdType; label: string }[] = [
  { value: "cumulative", label: "Cumulative" },
  { value: "non_cumulative", label: "Non-Cumulative" },
];

export const FD_HOLDER_OPTIONS: { value: FdHolder; label: string }[] = [
  { value: "self", label: "Self" },
  { value: "joint", label: "Joint" },
];

export const FD_HOLDER_LABELS: Record<FdHolder, string> = {
  self: "Self",
  joint: "Joint",
  family_member: "Family member",
};

export const TENURE_UNIT_OPTIONS: { value: TenureUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "months", label: "Months" },
  { value: "years", label: "Years" },
];

export const COMPOUNDING_OPTIONS: {
  value: CompoundingFrequency;
  label: string;
}[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "half_yearly", label: "Half-yearly" },
  { value: "yearly", label: "Yearly" },
  { value: "in_bank", label: "In bank" },
];

export const PAYOUT_OPTIONS: { value: PayoutFrequency; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "half_yearly", label: "Half-yearly" },
  { value: "yearly", label: "Yearly" },
  { value: "at_maturity", label: "At maturity" },
];

export const AUTO_RENEWAL_INSTRUCTION_OPTIONS: {
  value: Exclude<RenewalInstruction, "do_not_renew">;
  label: string;
}[] = [
  { value: "renew_principal", label: "Renew principal" },
  { value: "principal_and_interest", label: "Principal + Interest" },
];

export const fdSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter an FD name (at least 2 characters)")
      .max(100, "FD name must be 100 characters or fewer"),
    bankId: z.string().nullable().optional(),
    bank: z.string().trim().max(80, "Bank name must be 80 characters or fewer"),
    fdNumber: z
      .string()
      .trim()
      .max(60, "FD number must be 60 characters or fewer"),
    fdType: z.enum(["cumulative", "non_cumulative"]),
    holder: z.enum(["self", "joint", "family_member"]),
    memberIds: z.array(z.string()).max(10).optional(),
    memberNames: z.array(z.string()).max(10).optional(),
    principal: z
      .number({ error: "Enter a valid principal amount" })
      .finite("Enter a valid principal amount")
      .positive("Principal amount must be greater than 0")
      .max(1_000_000_000, "Principal amount is too large"),
    investmentDate: z
      .string()
      .regex(ISO_DATE_REGEX, "Select a valid investment date"),
    interestRate: z
      .number({ error: "Enter a valid interest rate" })
      .finite("Enter a valid interest rate")
      .positive("Interest rate must be greater than 0")
      .max(50, "Interest rate must be 50% or lower"),
    tenure: z
      .number({ error: "Enter a valid period" })
      .int("Period must be a whole number")
      .min(1, "Period must be at least 1")
      .max(36500, "Period is too large"),
    tenureUnit: z.enum(["days", "months", "years"]),
    compoundingFrequency: z
      .enum(["monthly", "quarterly", "half_yearly", "yearly", "in_bank"])
      .nullable(),
    interestPayoutFrequency: z
      .enum(["monthly", "quarterly", "half_yearly", "yearly", "at_maturity"])
      .nullable(),
    maturityDate: z
      .string()
      .regex(ISO_DATE_REGEX, "Select a valid maturity date"),
    autoRenewal: z.boolean(),
    renewalInstruction: z.enum([
      "renew_principal",
      "principal_and_interest",
      "do_not_renew",
    ]),
  })
  .superRefine((data, ctx) => {
    if (data.maturityDate < data.investmentDate) {
      ctx.addIssue({
        code: "custom",
        path: ["maturityDate"],
        message: "Maturity date cannot be before investment date",
      });
    }

    if (data.fdType === "cumulative" && !data.compoundingFrequency) {
      ctx.addIssue({
        code: "custom",
        path: ["compoundingFrequency"],
        message: "Select interest for a cumulative FD",
      });
    }

    if (data.fdType === "non_cumulative" && !data.interestPayoutFrequency) {
      ctx.addIssue({
        code: "custom",
        path: ["interestPayoutFrequency"],
        message: "Select interest payout frequency for a non-cumulative FD",
      });
    }

    if (data.autoRenewal && data.renewalInstruction === "do_not_renew") {
      ctx.addIssue({
        code: "custom",
        path: ["renewalInstruction"],
        message: "Select renewal instructions when auto renewal is enabled",
      });
    }
  });

export type FdFormInput = z.infer<typeof fdSchema>;
