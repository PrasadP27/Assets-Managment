import type { DefaultValues } from "react-hook-form"
import type { BankFormInput, MemberFormInput } from "./schemas"
import type { BankAccount, Member } from "./types"

/** Formats a bank account display label combining bank name and optional nickname. */
export function formatBankLabel(
  bank: Pick<BankAccount, "bankName" | "label">
): string {
  return bank.label ? `${bank.bankName} · ${bank.label}` : bank.bankName
}

/** Resolves a bank display name live by ID, falling back to the saved snapshot string. */
export function resolveBankName(
  banks: BankAccount[],
  bankId?: string | null,
  fallback = ""
): string {
  if (bankId) {
    const match = banks.find((item) => item.id === bankId)
    if (match) return formatBankLabel(match)
  }
  return fallback
}

/** Resolves a single member name live by ID, falling back to the saved snapshot string. */
export function resolveMemberName(
  members: Member[],
  memberId?: string | null,
  fallback = ""
): string {
  if (memberId) {
    const match = members.find((item) => item.id === memberId)
    if (match) return match.name
  }
  return fallback
}

/** Resolves multiple linked member IDs live, falling back to snapshot names per slot. */
export function resolveMemberNames(
  members: Member[],
  memberIds?: string[],
  fallbackNames?: string[]
): string[] {
  const ids = memberIds ?? []
  const fallbacks = fallbackNames ?? []
  if (ids.length === 0) return fallbacks.filter(Boolean)
  return ids
    .map((id, index) => resolveMemberName(members, id, fallbacks[index] ?? ""))
    .filter(Boolean)
}

/** Builds default form values for creating or editing a bank account. */
export function toBankFormValues(
  bank?: BankAccount | null
): DefaultValues<BankFormInput> {
  return {
    bankName: bank?.bankName ?? "",
    accountNumber: bank?.accountNumber ?? "",
    label: bank?.label ?? "",
  }
}

/** Builds default form values for creating or editing a member. */
export function toMemberFormValues(
  member?: Member | null
): DefaultValues<MemberFormInput> {
  return {
    name: member?.name ?? "",
    relation: member?.relation ?? "other",
    pan: member?.pan ?? "",
    phone: member?.phone ?? "",
    notes: member?.notes ?? "",
  }
}
