import type { TenureUnit } from "@/features/fds/types"

export type SipCategory = "rd" | "sip" | "lump_sum"
export type SipActiveFilter = "active" | "inactive"
export type SipExportScope = "both" | "rd" | "mf"

export type SipItem =
  | { kind: "rd"; data: RdRecord }
  | { kind: "mf"; data: MutualFund }

export type RdFrequency = "monthly" | "quarterly" | "half_yearly" | "yearly"
export type RdStatus = "active" | "maturing" | "matured"

export interface RdRecord {
  id: string
  bankId?: string | null
  bankName: string
  depositAmount: number
  interestRate: number
  period?: number
  periodUnit?: TenureUnit
  startDate: string
  endDate?: string
  isActive?: boolean
  /** Legacy fields kept optional for existing Firestore RD records. */
  maturityDate?: string
  frequency?: RdFrequency
  totalInstalments?: number
  paidInstalments?: number
  createdAt?: unknown
  updatedAt?: unknown
}

export type MfPlanType = "direct" | "regular"
export type MfInvestmentType = "sip" | "lump_sum"
export type MfSipFrequency = "daily" | "weekly" | "monthly" | "quarterly"
export type MfSipStatus = "active" | "paused" | "completed"

export interface MutualFund {
  id: string
  fundName: string
  planType: MfPlanType
  folioNumber: string
  investmentType: MfInvestmentType
  bankId?: string | null
  bankName?: string
  sipAmount: number | null
  frequency: MfSipFrequency | null
  startDate: string | null
  endDate: string | null
  installmentDay: number | null
  status: MfSipStatus | null
  isActive?: boolean
  investmentAmount: number | null
  investmentDate: string | null
  purchaseNav: number | null
  unitsPurchased: number | null
  totalInvested: number
  totalUnits: number
  createdAt?: unknown
  updatedAt?: unknown
}
