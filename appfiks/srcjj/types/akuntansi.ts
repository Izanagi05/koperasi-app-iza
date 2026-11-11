// Domain Type Definitions: Akuntansi & Jurnal (Accounting)

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';

export interface AkuntansiPeriod {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'LOCKED';
  closedBy?: string;
  closedAt?: string;
}

export interface AkuntansiAccount {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  group: string;
  parentAccountId?: string;
  reportPosition: 'BALANCE_SHEET' | 'PHU' | 'RELATED';
  normalBalance: 'DEBIT' | 'CREDIT';
  isActive: boolean;
}

export interface JournalLine {
  id?: string;
  accountingAccountId: string;
  description?: string;
  debit: number;
  credit: number;
  memberId?: string;
  loanId?: string;
  itemId?: string;
  assetId?: string;
}

export interface GeneralJournal {
  id: string;
  number: string;
  accountingPeriodId: string;
  date: string;
  type: 'TRANSACTION' | 'ADJUSTMENT' | 'DEPRECIATION' | 'OPENING_BALANCE' | 'CLOSING' | 'CORRECTION';
  description: string;
  financeTransactionId?: string;
  status: 'DRAFT' | 'POSTED' | 'CANCELLED';
  createdBy: string;
  postedBy?: string;
  postedAt?: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
}

export interface TrialBalanceRow {
  accountingAccountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  balance: number;
}

