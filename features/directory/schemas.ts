import { z } from "zod"
import type { MemberRelation } from "./types"

export const MEMBER_RELATION_OPTIONS: {
  value: MemberRelation
  label: string
}[] = [
  { value: "self", label: "Self" },
  { value: "spouse", label: "Spouse" },
  { value: "parent", label: "Parent" },
  { value: "child", label: "Child" },
  { value: "sibling", label: "Sibling" },
  { value: "other", label: "Other" },
]

export const MEMBER_RELATION_LABELS: Record<MemberRelation, string> = {
  self: "Self",
  spouse: "Spouse",
  parent: "Parent",
  child: "Child",
  sibling: "Sibling",
  other: "Other",
}

export const bankSchema = z.object({
  bankName: z
    .string()
    .trim()
    .min(2, "Enter a bank name (at least 2 characters)")
    .max(80, "Bank name must be 80 characters or fewer"),
  accountNumber: z
    .string()
    .trim()
    .max(40, "Account number must be 40 characters or fewer"),
  label: z
    .string()
    .trim()
    .max(60, "Label must be 60 characters or fewer"),
})

export const memberSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a member name (at least 2 characters)")
    .max(80, "Member name must be 80 characters or fewer"),
  relation: z.enum(["self", "spouse", "parent", "child", "sibling", "other"]),
  pan: z.string().trim().max(20, "PAN must be 20 characters or fewer"),
  phone: z.string().trim().max(20, "Phone must be 20 characters or fewer"),
  notes: z.string().trim().max(200, "Notes must be 200 characters or fewer"),
})

export const dematAccountSchema = z.object({
  id: z.string().trim(),
  accountNumber: z
    .string()
    .trim()
    .max(40, "Demat account number must be 40 characters or fewer"),
  label: z.string().trim().max(60, "Label must be 60 characters or fewer"),
})

export const brokerSchema = z.object({
  brokerName: z
    .string()
    .trim()
    .min(2, "Enter a broker name (at least 2 characters)")
    .max(80, "Broker name must be 80 characters or fewer"),
  dematAccounts: z
    .array(dematAccountSchema)
    .max(20, "You can add up to 20 demat accounts per broker"),
})

export type BankFormInput = z.infer<typeof bankSchema>
export type BrokerFormInput = z.infer<typeof brokerSchema>
export type MemberFormInput = z.infer<typeof memberSchema>
