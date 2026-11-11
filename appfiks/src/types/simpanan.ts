// Domain Type Definitions: Simpanan (Savings)

export type SimpananType = 'POKOK' | 'WAJIB' | 'SUKARELA';

export interface JenisSimpanan {
  id_jenis_simpanan: number | string;
  kode: string;
  nama: string;
  deskripsi?: string | null;
  nominal_standar?: number | null;
  wajib_dibayar: boolean;
  status_aktif: boolean;
}

export interface SimpananAccount {
  id: string;
  id_simpanan?: number | string;
  memberId: string;
  id_anggota?: number | string;
  savingsTypeId: string;
  id_jenis_simpanan?: number | string;
  nomor_rekening_simpanan?: string;
  targetSavingsSnapshot?: number;
  target_simpanan?: number;
  status: 'ACTIVE' | 'COMPLETED' | 'CLOSED' | string;
  tanggal_dibuka?: string;
}

export interface SimpananRule {
  id: string;
  savingsTypeId: string;
  targetAmount?: number;
  defaultAmount?: number;
  paymentPeriod: 'ONCE' | 'MONTHLY' | 'OTHER';
  effectiveFrom: string;
  effectiveUntil?: string;
  isActive: boolean;
  changedBy: string;
}

export interface SimpananTransaksi {
  id: string;
  id_transaksi_simpanan?: number | string;
  referenceNumber: string;
  nomor_referensi?: string;
  memberId: string;
  id_anggota?: number | string;
  memberName: string;
  nama_anggota?: string;
  memberNumber?: string;
  nomor_anggota?: string;
  type: SimpananType;
  jenis_simpanan?: string;
  id_jenis_simpanan?: number | string;
  amount: number;
  nominal?: number;
  transactionDate: string;
  tanggal_pembayaran?: string;
  periode?: string | null;
  recordedBy: string;
  dicatat_oleh?: number | string;
  notes?: string;
  catatan?: string | null;
  paymentMethod?: string;
  metode_pembayaran?: string;
  proofImageUrl?: string | null;
  bukti_pembayaran?: string | null;
  jenis_transaksi?: 'setor' | 'tarik';
  status?: 'menunggu' | 'diterima' | 'ditolak' | 'PENDING_VERIFIKASI' | 'CONFIRMED' | 'DITOLAK' | string;
  verifiedAt?: string;
  rejectionReason?: string;
  simpanan?: any;
  anggota?: any;
}

export interface AnggotaSimpananSummary {
  memberId: string;
  totalSimpananPokok: number;
  totalSimpananWajib: number;
  totalSimpanan: number;
  lastDepositDate?: string;
}

