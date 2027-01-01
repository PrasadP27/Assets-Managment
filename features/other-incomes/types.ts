export type IncomeAssetType = "property" | "shop" | "land" | "other"
export type OwnershipType = "single" | "joint"
export type IncomeMode = "none" | "recurring" | "lump_sum"
export type IncomeFrequency = "monthly" | "quarterly" | "half_yearly" | "yearly"
export type IncomeScheduleTiming = "start" | "mid" | "end" | "custom"
export type IncomeAssetStatus = "on_rent" | "empty"

export interface JointHolder {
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
  incomeTiming?: IncomeScheduleTiming | null
  incomeDay: number | null
  frequency: IncomeFrequency | null
  lumpSumAmount: number | null
  lumpSumDate: string | null
  agreementMade: boolean
  agreementStartDate: string | null
  agreementPeriodMonths: number | null
  depositTaken: number
  createdAt?: unknown
  updatedAt?: unknown
}
