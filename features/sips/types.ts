export type SipsTab = "all" | "rd" | "mf"

export type RdFrequency = "monthly" | "quarterly" | "half_yearly" | "yearly"
export type RdStatus = "active" | "maturing" | "matured" | "completed"

export interface RdRecord {
  id: string
  bankId?: string | null
  bankName: string
  depositAmount: number
  interestRate: number
  startDate: string
  maturityDate: string
  frequency: RdFrequency
  totalInstalments: number
  paidInstalments: number
  createdAt?: unknown
  updatedAt?: unknown
}

export type MfPlanType = "direct" | "regular"
export type MfInvestmentType = "sip" | "lump_sum"
export type MfSipFrequency = "daily" | "weekly" | "monthly" | "quarterly"
export type MfSipStatus = "active" | "paused" | "completed"
export type MfTransactionType =
  | "purchase"
  | "additional_purchase"
  | "redemption"

export interface MutualFund {
  id: string
  fundName: string
  planType: MfPlanType
  folioNumber: string
  investmentType: MfInvestmentType
  sipAmount: number | null
  frequency: MfSipFrequency | null
  startDate: string | null
  endDate: string | null
  installmentDay: number | null
  status: MfSipStatus | null
  investmentAmount: number | null
  investmentDate: string | null
  purchaseNav: number | null
  unitsPurchased: number | null
  totalInvested: number
  totalUnits: number
  createdAt?: unknown
  updatedAt?: unknown
}

export interface MfTransaction {
  id: string
  type: MfTransactionType
  date: string
  amount: number
  nav: number
  units: number
  reference: string
  notes: string
  createdAt?: unknown
}
