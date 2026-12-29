export type FdStatus = "active" | "maturing" | "matured";
export type FdType = "cumulative" | "non_cumulative";
export type FdHolder = "self" | "joint" | "family_member";
export type TenureUnit = "days" | "months" | "years";
export type CompoundingFrequency =
  "monthly" | "quarterly" | "half_yearly" | "yearly" | "in_bank";
export type PayoutFrequency =
  "monthly" | "quarterly" | "half_yearly" | "yearly" | "at_maturity";
export type RenewalInstruction =
  "renew_principal" | "principal_and_interest" | "do_not_renew";

export interface FixedDeposit {
  id: string;
  name: string;
  bankId?: string | null;
  bank?: string;
  fdNumber: string;
  fdType: FdType;
  holder: FdHolder;
  memberIds?: string[];
  memberNames?: string[];
  principal: number;
  investmentDate: string;
  interestRate: number;
  tenure: number;
  tenureUnit: TenureUnit;
  compoundingFrequency: CompoundingFrequency | null;
  interestPayoutFrequency: PayoutFrequency | null;
  maturityDate: string;
  autoRenewal: boolean;
  renewalInstruction: RenewalInstruction;
  createdAt?: unknown;
  updatedAt?: unknown;
}
