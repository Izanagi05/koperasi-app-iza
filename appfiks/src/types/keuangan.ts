// Domain Type Definitions: Keuangan & Kas (Finance & Cash)

export type CashTransaksiCategory =
  | 'SIMPANAN_POKOK'
  | 'SIMPANAN_WAJIB'
  | 'PENCAIRAN_PINJAMAN'
  | 'PEMBAYARAN_CICILAN'
  | 'BIAYA_ADMIN_PINJAMAN'
  | 'OPERASIONAL_MASUK'
  | 'OPERASIONAL_KELUAR';

export interface CashTransaksi {
  id: string;
  referenceNumber: string;
  type: 'INCOME' | 'EXPENSE';
  category: CashTransaksiCategory;
  amount: number;
  date: string;
  description: string;
  relatedId?: string; // loanId or savingsId
  recordedBy: string;
}

export interface CashBankAccount {
  id: string;
  id_akun_kas_bank?: number | string;
  code?: string;
  kode?: string;
  name: string;
  nama?: string;
  type: 'CASH' | 'BANK' | 'PETTY_CASH';
  tipe?: string;
  bankName?: string;
  accountNumber?: string;
  accountOwner?: string;
  nomor_rekening?: string | null;
  openingBalance?: number;
  saldo_awal?: number;
  openingBalanceDate?: string;
  accountingAccountId?: string;
  isActive: boolean;
  status_aktif?: boolean;
}

export interface KeuanganTransaksi {
  id: string;
  id_transaksi_keuangan?: number | string;
  referenceNumber: string;
  nomor_transaksi?: string;
  date: string;
  tanggal_transaksi?: string;
  direction: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  categoryId: string;
  id_kategori_transaksi?: number | string;
  cashBankAccountId: string;
  id_akun_kas_asal?: number | string | null;
  id_akun_kas_tujuan?: number | string | null;
  paymentMethod?: string;
  sourceCashBankAccountId?: string;
  targetCashBankAccountId?: string;
  amount: number;
  nominal?: number;
  description: string;
  deskripsi?: string | null;
  sourceModule?: string;
  referensi_modul?: string | null;
  sourceId?: string;
  referensi_id?: number | string | null;
  status: 'DRAFT' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'POSTED' | 'CANCELLED' | string;
  createdBy: string;
  dicatat_oleh?: number | string;
  verifiedBy?: string;
  diverifikasi_oleh?: number | string | null;
  verifiedAt?: string;
  diverifikasi_pada?: string | null;
  postedAt?: string;
}

export interface OperatingExpense {
  id: string;
  referenceNumber: string;
  date: string;
  categoryId: string;
  description: string;
  amount: number;
  cashBankAccountId?: string;
  payee?: string;
  receiptNumber?: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'PAID' | 'CANCELLED';
  financeTransactionId?: string;
  recordedBy: string;
  notes?: string;
  accountingAccountId?: string;
}

