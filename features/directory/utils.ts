import type { DefaultValues } from "react-hook-form"
import type {
  BankFormInput,
  BrokerFormInput,
  MemberFormInput,
} from "./schemas"
import type { BankAccount, Broker, DematAccount, Member } from "./types"

/** Generates a compact unique ID for a nested demat account row. */
export function createDematId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `demat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** Strips completely empty demat rows and ensures every remaining row has an ID. */
export function normalizeDematAccounts(
  rows: BrokerFormInput["dematAccounts"]
): DematAccount[] {
  return rows
    .map((row) => ({
      id: row.id.trim() || createDematId(),
      accountNumber: row.accountNumber.trim(),
      label: row.label.trim(),
    }))
    .filter((row) => row.accountNumber.length > 0 || row.label.length > 0)
}

/** Formats a demat display label combining optional nickname and account number. */
export function formatDematLabel(
  demat: Pick<DematAccount, "accountNumber" | "label">
): string {
  if (demat.label && demat.accountNumber) {
    return `${demat.label} · ${demat.accountNumber}`
  }
  return demat.label || demat.accountNumber || "Demat account"
}

/** Resolves a broker display name live by ID, falling back to the saved snapshot string. */
export function resolveBrokerName(
  brokers: Broker[],
  brokerId?: string | null,
  fallback = ""
): string {
  if (brokerId) {
    const match = brokers.find((item) => item.id === brokerId)
    if (match) return match.brokerName
  }
  return fallback
}

/** Resolves a demat display label live by IDs, falling back to the saved snapshot string. */
export function resolveDematLabel(
  brokers: Broker[],
  brokerId?: string | null,
  dematId?: string | null,
  fallback = ""
): string {
  if (brokerId && dematId) {
    const broker = brokers.find((item) => item.id === brokerId)
    const demat = broker?.dematAccounts.find((item) => item.id === dematId)
    if (demat) return formatDematLabel(demat)
  }
  return fallback
}

/** Builds default form values for creating or editing a broker with demat accounts. */
export function toBrokerFormValues(
  broker?: Broker | null
): DefaultValues<BrokerFormInput> {
  if (broker) {
    return {
      brokerName: broker.brokerName,
      dematAccounts:
        broker.dematAccounts.length > 0
          ? broker.dematAccounts.map((demat) => ({ ...demat }))
          : [{ id: createDematId(), accountNumber: "", label: "" }],
    }
  }
  return {
    brokerName: "",
    dematAccounts: [{ id: createDematId(), accountNumber: "", label: "" }],
  }
}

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
