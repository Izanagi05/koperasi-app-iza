// Domain Type Definitions: Sisa Hasil Usaha (SHU)

export type ShuSchemeStatus = 'DRAFT' | 'APPROVED' | 'INACTIVE';
export type ShuCalculationStatus = 'DRAFT' | 'REVIEWED' | 'APPROVED' | 'CANCELLED';

export type ShuDistributionMethod =
  | 'FIXED'
  | 'SAVINGS'
  | 'LOAN_SERVICE'
  | 'PURCHASES'
  | 'TRAINING'
  | 'APPROVED_METHOD';

export interface ShuScheme {
  id: string;
  code: string;
  name: string;
  description?: string;
  fiscalYear: number;
  validFrom?: string;
  validUntil?: string;
  allocationBasis: string;
  status: ShuSchemeStatus;
  appointedBy?: string;
  appointedAt?: string;
}

export interface ShuSchemeComponent {
  id: string;
  schemeId: string;
  parentComponentId?: string;
  code: string;
  name: string;
  hierarchyLevel: number;
  percentage: number;
  percentageBasis: 'TOTAL_SHU' | 'PARENT_ALLOCATION';
  distributionMethod: ShuDistributionMethod;
  recipientType: 'MEMBER' | 'MANAGEMENT' | 'SUPERVISOR' | 'EMPLOYEE' | 'FUND' | 'GROUP' | 'OTHER';
  calculationBasisCode: string;
  displayOrder: number;
  isActive: boolean;
  children?: ShuSchemeComponent[];
}

export interface ShuPeriod {
  id: string;
  accountingPeriodId: string;
  fiscalYear: number;
  startDate: string;
  endDate: string;
  status: 'OPEN' | 'CALCULATING' | 'PENDING_APPROVAL' | 'APPROVED' | 'CLOSED';
  meetingDecisionNumber?: string;
  decisionDate?: string;
}

export interface ShuCalculation {
  id: string;
  shuPeriodId: string;
  schemeId: string;
  version: number;
  operatingSurplusBeforeTax: number;
  taxesAndAdjustments: number;
  distributionBasis: number;
  totalAllocated: number;
  allocationDifference: number;
  status: ShuCalculationStatus;
  calculatedBy: string;
  reviewedBy?: string;
  approvedBy?: string;
  approvedAt?: string;
  notes?: string;
}

export interface ShuAllocation {
  id: string;
  calculationId: string;
  schemeComponentId: string;
  basisAmount: number;
  percentageSnapshot: number;
  allocatedAmount: number;
}

export interface ShuRecipient {
  id: string;
  calculationId: string;
  recipientType: 'MEMBER' | 'USER' | 'MANAGEMENT' | 'SUPERVISOR' | 'EMPLOYEE' | 'FUND' | 'OTHER';
  memberId?: string;
  userId?: string;
  nameSnapshot: string;
  basicSavingsSnapshot: number;
  mandatorySavingsSnapshot: number;
  totalSavingsSnapshot: number;
  remainingDebtSnapshot: number;
  loanServiceSnapshot: number;
  purchasesSnapshot: number;
  trainingSnapshot: number;
  grossShu: number;
  totalDeductions: number;
  netShu: number;
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
}

export interface ShuRecipientComponent {
  id: string;
  recipientResultId: string;
  schemeComponentId: string;
  recipientBasisAmount: number;
  collectiveBasisAmount: number;
  percentageOfParent: number;
  recipientShare: number;
  componentAllocation: number;
  shuAmount: number;
}

export interface ShuDeductionRule {
  id: string;
  code: string;
  name: string;
  type: 'TAX' | 'DEBT_SETTLEMENT' | 'OTHER';
  method: 'PERCENTAGE' | 'FIXED_AMOUNT';
  percentageValue?: number;
  fixedAmount?: number;
  basis: string;
  validFrom: string;
  validUntil?: string;
  isActive: boolean;
  legalBasis?: string;
  appointedBy: string;
}

export interface ShuDeduction {
  id: string;
  recipientResultId: string;
  deductionRuleId: string;
  basisAmount: number;
  percentageSnapshot?: number;
  deductionAmount: number;
  loanId?: string;
  status: 'DRAFT' | 'APPROVED' | 'CANCELLED';
  notes?: string;
}

export interface ShuPayment {
  id: string;
  recipientResultId: string;
  paymentDate: string;
  amount: number;
  method: 'CASH' | 'TRANSFER';
  cashBankAccountId: string;
  financeTransactionId?: string;
  referenceNumber: string;
  status: 'REQUESTED' | 'COMPLETED' | 'CANCELLED';
  processedBy: string;
  notes?: string;
}

