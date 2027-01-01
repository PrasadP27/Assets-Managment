export type MemberRelation =
  | "self"
  | "spouse"
  | "parent"
  | "child"
  | "sibling"
  | "other"

export interface BankAccount {
  id: string
  bankName: string
  accountNumber: string
  label: string
  createdAt?: unknown
  updatedAt?: unknown
}

export interface Member {
  id: string
  name: string
  relation: MemberRelation
  pan: string
  phone: string
  notes: string
  createdAt?: unknown
  updatedAt?: unknown
}

export interface DematAccount {
  id: string
  accountNumber: string
  label: string
}

export interface Broker {
  id: string
  brokerName: string
  dematAccounts: DematAccount[]
  createdAt?: unknown
  updatedAt?: unknown
}

export type DirectoryTab = "members" | "banks" | "brokers"
