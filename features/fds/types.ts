export type FdStatus = "active" | "maturing" | "matured"

export interface FixedDeposit {
  id: string
  fdNumber: string
  bank: string
  accountHolder: string
  principal: number
  interestRate: number
  startDate: string
  maturityDate: string
  status: FdStatus
}
