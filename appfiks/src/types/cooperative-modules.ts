/**
 * API contracts for modules described in the cooperative database specification.
 * Monetary amounts are numbers in rupiah; the backend should persist them as DECIMAL.
 */

export type RecordStatus = 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'INACTIVE' | 'POSTED' | 'CANCELLED'

export interface CashBankAccount {
  id: string
  code: string
  name: string
  type: 'CASH' | 'BANK' | 'PETTY_CASH'
  accountNumber?: string
  openingBalance: number
  openingBalanceDate?: string
  accountingAccountId?: string
  isActive: boolean
}

export interface KeuanganTransaksi {
  id: string
  referenceNumber: string
  date: string
  direction: 'INCOME' | 'EXPENSE' | 'TRANSFER'
  categoryId: string
  cashBankAccountId: string
  paymentMethod?: string
  sourceCashBankAccountId?: string
  targetCashBankAccountId?: string
  amount: number
  description: string
  sourceModule?: string
  sourceId?: string
  status: 'DRAFT' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'POSTED' | 'CANCELLED'
  createdBy: string
  verifiedBy?: string
  verifiedAt?: string
  postedAt?: string
}

export interface OperatingExpense {
  id: string
  referenceNumber: string
  date: string
  categoryId: string
  description: string
  amount: number
  cashBankAccountId?: string
  payee?: string
  receiptNumber?: string
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'PAID' | 'CANCELLED'
  financeTransactionId?: string
  recordedBy: string
  notes?: string
  /** Akun beban yang didebit saat dibayar (opsional; bila kosong memakai akun pada kategori). */
  accountingAccountId?: string
}

export interface MerchandiseCategory {
  id: string
  code: string
  name: string
  description?: string
  isActive: boolean
}

export interface MerchandiseItem {
  id: string
  code: string
  categoryId?: string
  name: string
  unit: string
  minimumStock?: number
  currentStock: number
  averageCost: number
  sellingPrice: number
  isActive: boolean
}

export interface MerchandiseDocumentLine {
  id?: string
  itemId: string
  quantity: number
  unitPrice: number
  subtotal: number
  costOfGoodsUnit?: number
  subtotalCostOfGoods?: number
}

export interface MerchandisePurchase {
  id: string
  number: string
  date: string
  supplierName: string
  invoiceNumber?: string
  lines: MerchandiseDocumentLine[]
  total: number
  status: 'DRAFT' | 'RECEIVED' | 'POSTED' | 'CANCELLED'
  financeTransactionId?: string
  recordedBy: string
  notes?: string
}

export interface MerchandiseSale {
  id: string
  number: string
  date: string
  memberId?: string
  buyerName?: string
  lines: MerchandiseDocumentLine[]
  total: number
  status: 'DRAFT' | 'COMPLETED' | 'POSTED' | 'CANCELLED'
  financeTransactionId?: string
  recordedBy: string
  notes?: string
}

export interface PersediaanMovement {
  id: string
  itemId: string
  date: string
  type: 'OPENING_STOCK' | 'PURCHASE_IN' | 'SALE_OUT' | 'RETURN' | 'ADJUSTMENT'
  quantityIn: number
  quantityOut: number
  unitCost: number
  value: number
  sourceModule: string
  sourceId: string
  createdBy: string
  notes?: string
}

export interface FixedAsset {
  id: string
  code: string
  name: string
  purchaseDate: string
  quantity: number
  unitPrice: number
  acquisitionCost: number
  residualValue: number
  usefulLifeMonths: number
  depreciationMethod: 'STRAIGHT_LINE' | 'OTHER'
  assetAccountId: string
  accumulatedDepreciationAccountId: string
  depreciationExpenseAccountId: string
  depreciationStartDate: string
  status: 'ACTIVE' | 'SOLD' | 'DAMAGED' | 'WRITTEN_OFF'
  openingAccumulatedDepreciation: number
  location?: string
  responsiblePerson?: string
}

export interface AssetDepreciation {
  id: string
  assetId: string
  accountingPeriodId: string
  calculationDate: string
  acquisitionCostSnapshot: number
  openingAccumulatedDepreciation: number
  periodDepreciation: number
  closingAccumulatedDepreciation: number
  closingBookValue: number
  status: 'DRAFT' | 'POSTED' | 'CANCELLED'
  journalId?: string
  calculatedBy: string
}

export interface AkuntansiPeriod {
  id: string
  name: string
  startDate: string
  endDate: string
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'LOCKED'
  closedBy?: string
  closedAt?: string
}

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'

export interface AkuntansiAccount {
  id: string
  code: string
  name: string
  type: AccountType
  group: string
  parentAccountId?: string
  reportPosition: 'BALANCE_SHEET' | 'PHU' | 'RELATED'
  normalBalance: 'DEBIT' | 'CREDIT'
  isActive: boolean
}

export interface JournalLine {
  id?: string
  accountingAccountId: string
  description?: string
  debit: number
  credit: number
  memberId?: string
  loanId?: string
  itemId?: string
  assetId?: string
}

export interface GeneralJournal {
  id: string
  number: string
  accountingPeriodId: string
  date: string
  type: 'TRANSACTION' | 'ADJUSTMENT' | 'DEPRECIATION' | 'OPENING_BALANCE' | 'CLOSING' | 'CORRECTION'
  description: string
  financeTransactionId?: string
  status: 'DRAFT' | 'POSTED' | 'CANCELLED'
  createdBy: string
  postedBy?: string
  postedAt?: string
  lines: JournalLine[]
  totalDebit: number
  totalCredit: number
}

export interface TrialBalanceRow {
  accountingAccountId: string
  accountCode: string
  accountName: string
  debit: number
  credit: number
  balance: number
}

export type ShuSchemeStatus = 'DRAFT' | 'APPROVED' | 'INACTIVE'
export type ShuCalculationStatus = 'DRAFT' | 'REVIEWED' | 'APPROVED' | 'CANCELLED'

export interface ShuScheme {
  id: string
  code: string
  name: string
  description?: string
  fiscalYear: number
  validFrom?: string
  validUntil?: string
  allocationBasis: string
  status: ShuSchemeStatus
  appointedBy?: string
  appointedAt?: string
}

export type ShuDistributionMethod =
  | 'FIXED'
  | 'SAVINGS'
  | 'LOAN_SERVICE'
  | 'PURCHASES'
  | 'TRAINING'
  | 'APPROVED_METHOD'

export interface ShuSchemeComponent {
  id: string
  schemeId: string
  parentComponentId?: string
  code: string
  name: string
  hierarchyLevel: number
  percentage: number
  percentageBasis: 'TOTAL_SHU' | 'PARENT_ALLOCATION'
  distributionMethod: ShuDistributionMethod
  recipientType: 'MEMBER' | 'MANAGEMENT' | 'SUPERVISOR' | 'EMPLOYEE' | 'FUND' | 'GROUP' | 'OTHER'
  calculationBasisCode: string
  displayOrder: number
  isActive: boolean
  children?: ShuSchemeComponent[]
}

export interface ShuPeriod {
  id: string
  accountingPeriodId: string
  fiscalYear: number
  startDate: string
  endDate: string
  status: 'OPEN' | 'CALCULATING' | 'PENDING_APPROVAL' | 'APPROVED' | 'CLOSED'
  meetingDecisionNumber?: string
  decisionDate?: string
}

export interface ShuCalculation {
  id: string
  shuPeriodId: string
  schemeId: string
  version: number
  operatingSurplusBeforeTax: number
  taxesAndAdjustments: number
  distributionBasis: number
  totalAllocated: number
  allocationDifference: number
  status: ShuCalculationStatus
  calculatedBy: string
  reviewedBy?: string
  approvedBy?: string
  approvedAt?: string
  notes?: string
}

export interface ShuAllocation {
  id: string
  calculationId: string
  schemeComponentId: string
  basisAmount: number
  percentageSnapshot: number
  allocatedAmount: number
}

export interface ShuRecipient {
  id: string
  calculationId: string
  recipientType: 'MEMBER' | 'USER' | 'MANAGEMENT' | 'SUPERVISOR' | 'EMPLOYEE' | 'FUND' | 'OTHER'
  memberId?: string
  userId?: string
  nameSnapshot: string
  basicSavingsSnapshot: number
  mandatorySavingsSnapshot: number
  totalSavingsSnapshot: number
  remainingDebtSnapshot: number
  loanServiceSnapshot: number
  purchasesSnapshot: number
  trainingSnapshot: number
  grossShu: number
  totalDeductions: number
  netShu: number
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID'
}

export interface ShuRecipientComponent {
  id: string
  recipientResultId: string
  schemeComponentId: string
  recipientBasisAmount: number
  collectiveBasisAmount: number
  percentageOfParent: number
  recipientShare: number
  componentAllocation: number
  shuAmount: number
}

export interface ShuDeductionRule {
  id: string
  code: string
  name: string
  type: 'TAX' | 'DEBT_SETTLEMENT' | 'OTHER'
  method: 'PERCENTAGE' | 'FIXED_AMOUNT'
  percentageValue?: number
  fixedAmount?: number
  basis: string
  validFrom: string
  validUntil?: string
  isActive: boolean
  legalBasis?: string
  appointedBy: string
}

export interface ShuDeduction {
  id: string
  recipientResultId: string
  deductionRuleId: string
  basisAmount: number
  percentageSnapshot?: number
  deductionAmount: number
  loanId?: string
  status: 'DRAFT' | 'APPROVED' | 'CANCELLED'
  notes?: string
}

export interface ShuPayment {
  id: string
  recipientResultId: string
  paymentDate: string
  amount: number
  method: 'CASH' | 'TRANSFER'
  cashBankAccountId: string
  financeTransactionId?: string
  referenceNumber: string
  status: 'REQUESTED' | 'COMPLETED' | 'CANCELLED'
  processedBy: string
  notes?: string
}

export interface CmsPage {
  id: string
  slug: string
  title: string
  status: 'DRAFT' | 'PUBLISHED'
  createdBy: string
  updatedBy: string
  publishedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CmsContentBlock {
  id: string
  pageId: string
  code: string
  type: string
  title?: string
  content: unknown
  displayOrder: number
  isActive: boolean
  updatedBy: string
  updatedAt: string
}

export interface CmsMedia {
  id: string
  filename: string
  location: string
  mimeType: string
  altText?: string
  uploadedBy: string
  createdAt: string
}

export interface SystemSetting<T = unknown> {
  id: string
  key: string
  value: T
  valueType: 'STRING' | 'INTEGER' | 'BOOLEAN' | 'DECIMAL' | 'JSON'
  description?: string
  updatedBy: string
  updatedAt: string
}


export interface AnggotaDocument {
  id: string
  memberId: string
  type: string
  fileLocation: string
  originalFilename: string
  verificationStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  verificationNotes?: string
  uploadedBy: string
  verifiedBy?: string
  verifiedAt?: string
}

export interface KeanggotaanVerificationRecord {
  id: string
  memberId: string
  stage: string
  decision: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED'
  examinerId: string
  notes?: string
  verifiedAt?: string
}

export interface AnggotaStatusHistory {
  id: string
  memberId: string
  previousStatus?: string
  nextStatus: string
  reason?: string
  changedBy: string
  createdAt: string
}

export interface SimpananRule {
  id: string
  savingsTypeId: string
  targetAmount?: number
  defaultAmount?: number
  paymentPeriod: 'ONCE' | 'MONTHLY' | 'OTHER'
  effectiveFrom: string
  effectiveUntil?: string
  isActive: boolean
  changedBy: string
}

export interface SimpananAccount {
  id: string
  memberId: string
  savingsTypeId: string
  savingsRuleId?: string
  targetSavingsSnapshot?: number
  status: 'ACTIVE' | 'COMPLETED' | 'CLOSED'
}

export interface PinjamanProduct {
  id: string
  code: string
  name: string
  description?: string
  forProspectiveMembers: boolean
  isActive: boolean
}

export interface PinjamanRule {
  id: string
  loanProductId: string
  minimumAmount?: number
  maximumAmount?: number
  serviceMethod: 'FIXED' | 'PERCENTAGE' | 'OTHER'
  servicePercentage?: number
  administrationFee?: number
  lateFeeConfiguration?: number
  minimumTenorMonths?: number
  maximumTenorMonths?: number
  paymentModel: 'SCHEDULED_INSTALLMENT' | 'FLEXIBLE'
  maximumProspectiveMemberApplications?: number
  maximumRefinancing?: number
  effectiveFrom: string
  effectiveUntil?: string
  isActive: boolean
  changedBy: string
}

export interface PinjamanApprovalStep {
  id: string
  loanProductId: string
  order: number
  approverRoleId: string
  stageName: string
  approvalRequired: boolean
  effectiveFrom: string
  effectiveUntil?: string
  isActive: boolean
}

export interface PinjamanApprovalRecord {
  id: string
  loanId: string
  approvalStepId: string
  approverId?: string
  decision: 'PENDING' | 'APPROVED' | 'REJECTED'
  notes?: string
  decidedAt?: string
}

export interface PinjamanDisbursement {
  id: string
  loanId: string
  amount: number
  date: string
  paymentMethod: 'CASH' | 'TRANSFER'
  referenceNumber?: string
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED'
  financeTransactionId?: string
  processedBy: string
  notes?: string
}

export interface PinjamanPaymentDetail {
  id: string
  paymentId: string
  componentType: 'PRINCIPAL' | 'SERVICE' | 'FEE' | 'ADMIN' | 'OTHER'
  amount: number
  notes?: string
}

export interface LogAuditTrailRecord {
  id: string
  userId?: string
  action: string
  module: string
  tableName?: string
  dataId?: string
  previousData?: unknown
  nextData?: unknown
  ipAddress?: string
  userAgent?: string
  createdAt: string
}
