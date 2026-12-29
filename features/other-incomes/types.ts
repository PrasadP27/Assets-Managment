export type IncomeAssetType = "property" | "shop" | "land" | "other"
export type OwnershipType = "single" | "joint"
export type IncomeMode = "none" | "recurring" | "lump_sum"
export type IncomeFrequency = "monthly" | "quarterly" | "half_yearly" | "yearly"
export type IncomeEntryStatus = "received" | "pending" | "empty"

export interface JointHolder {
  memberId?: string | null
  name: string
  sharePercent: number
}

export interface OtherIncomeAsset {
  id: string
  name: string
  type: IncomeAssetType
  address: string
  isOnRent: boolean
  hasIncome: boolean
  incomeMode: IncomeMode
  ownershipType: OwnershipType
  mySharePercent: number
  jointHolders: JointHolder[]
  recurringIncome: number | null
  incomeDay: number | null
  frequency: IncomeFrequency | null
  lumpSumAmount: number | null
  lumpSumDate: string | null
  agreementMade: boolean
  agreementStartDate: string | null
  agreementPeriodMonths: number | null
  remindAfterMonths: number | null
  depositTaken: number
  totalReceived: number
  myTotalReceived: number
  createdAt?: unknown
  updatedAt?: unknown
}

export interface IncomeEntry {
  id: string
  date: string
  grossAmount: number
  myShareAmount: number
  status: IncomeEntryStatus
  notes: string
  createdAt?: unknown
}
