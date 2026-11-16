// Domain Type Definitions: Pinjaman (Loans)

export type PinjamanStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'DISBURSED'
  | 'ACTIVE'
  | 'EXTENDED'
  | 'PAID_OFF'
  | 'diajukan'
  | 'disetujui'
  | 'ditolak'
  | 'dibatalkan'
  | 'aktif'
  | 'lunas'
  | 'macet';

export interface PinjamanPeriod {
  id: string;
  periodNumber: number;
  startDate: string;
  endDate: string;
  adminFee: number;
  adminFeePaid: boolean;
  adminFeePaidAt?: string;
  status: 'ACTIVE' | 'COMPLETED' | 'EXTENDED' | string;
  notes?: string;
}

export interface InstallmentSchedule {
  id: string;
  monthNumber: number;
  periodNumber: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  paidAt?: string;
  status: 'UPCOMING' | 'DUE' | 'PAID' | string;
}

export interface Pinjaman {
  id: string;
  id_pinjaman?: string | number;
  loanNumber: string;
  nomor_pengajuan?: string;
  memberId: string;
  id_anggota?: number | string;
  memberName: string;
  memberNumber: string;
  principalAmount: number;
  jumlah_pokok_pengajuan?: number;
  jumlah_pokok_disetujui?: number | null;
  tenorMonths: number;
  tenor_bulan_diajukan?: number;
  tenor_bulan_disetujui?: number | null;
  purpose: string;
  tujuan?: string | null;
  status: PinjamanStatus;
  skema_pembayaran?: 'tetap' | 'bebas';
  monthlyInstallment: number;
  totalRepayment: number;
  totalAdminFees: number;
  remainingBalance: number;
  sisa_pinjaman?: number;
  paidBalance: number;
  applicationDate: string;
  tanggal_pengajuan?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  approvedAt?: string;
  approvedBy?: string;
  disbursedAt?: string;
  disbursedBy?: string;
  completedAt?: string;
  periods: PinjamanPeriod[];
  installments: InstallmentSchedule[];
  anggota?: {
    id_anggota?: number | string;
    nomor_anggota?: string;
    nama_lengkap?: string;
    status_keanggotaan?: string;
  };
  jenis_pinjaman?: {
    id_jenis_pinjaman?: number | string;
    nama?: string;
    minimal_pinjaman?: number;
    maksimal_pinjaman?: number;
    biaya_administrasi?: number;
    periode_biaya_bulan?: number;
  };
  periode?: any[];
  pencairan?: any[];
  pembayaran?: any[];
}

export interface PinjamanProduct {
  id: string;
  id_jenis_pinjaman?: number | string;
  id_pinjaman?: number | string; // Compatibility alias
  code: string;
  kode?: string;
  name: string;
  nama?: string;
  description?: string;
  deskripsi?: string | null;
  forProspectiveMembers: boolean;
  isActive: boolean;
  status_aktif?: boolean;
}

export interface PinjamanRule {
  id: string;
  loanProductId: string;
  minimumAmount?: number;
  maximumAmount?: number;
  serviceMethod: 'FIXED' | 'PERCENTAGE' | 'OTHER';
  servicePercentage?: number;
  administrationFee?: number;
  lateFeeConfiguration?: number;
  minimumTenorMonths?: number;
  maximumTenorMonths?: number;
  paymentModel: 'SCHEDULED_INSTALLMENT' | 'FLEXIBLE';
  maximumProspectiveMemberApplications?: number;
  maximumRefinancing?: number;
  effectiveFrom: string;
  effectiveUntil?: string;
  isActive: boolean;
  changedBy: string;
}

export interface PinjamanApprovalStep {
  id: string;
  loanProductId: string;
  order: number;
  approverRoleId: string;
  stageName: string;
  approvalRequired: boolean;
  effectiveFrom: string;
  effectiveUntil?: string;
  isActive: boolean;
}

export interface PinjamanApprovalRecord {
  id: string;
  loanId: string;
  approvalStepId: string;
  approverId?: string;
  decision: 'PENDING' | 'APPROVED' | 'REJECTED';
  notes?: string;
  decidedAt?: string;
}

export interface PinjamanDisbursement {
  id: string;
  loanId: string;
  amount: number;
  date: string;
  paymentMethod: 'CASH' | 'TRANSFER';
  referenceNumber?: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  financeTransactionId?: string;
  processedBy: string;
  notes?: string;
}

export interface PinjamanPaymentDetail {
  id: string;
  paymentId: string;
  componentType: 'PRINCIPAL' | 'SERVICE' | 'FEE' | 'ADMIN' | 'OTHER';
  amount: number;
  notes?: string;
}

