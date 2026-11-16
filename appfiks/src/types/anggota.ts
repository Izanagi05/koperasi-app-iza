// Domain Type Definitions: Keanggotaan (Members)
import type { AnggotaStatus } from './auth';

export type { AnggotaStatus };

export interface Anggota {
  id: string;
  id_anggota?: number | string;
  nomor_anggota?: string;
  nomor_register?: string;
  total_simpanan_pokok?: number;
  level_akses?: number;
  memberNumber?: string;
  userId?: string;
  id_pengguna?: number | string | null;
  nama_lengkap?: string;
  fullName?: string;
  name?: string;
  nik?: string;
  foto_ktp?: string | null;
  email?: string | null;
  phone?: string | null;
  nomor_telepon?: string | null;
  address?: string | null;
  alamat?: string | null;
  occupation?: string | null;
  pekerjaan?: string | null;
  nama_perusahaan?: string | null;
  jabatan?: string | null;
  alamat_pekerjaan?: string | null;
  birthDate?: string | null;
  tanggal_lahir?: string | null;
  birthPlace?: string | null;
  tempat_lahir?: string | null;
  jenis_kelamin?: string | null;
  gender?: string | null;
  status?: AnggotaStatus | string;
  status_keanggotaan?: AnggotaStatus;
  registrationDate?: string;
  created_at?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  activatedAt?: string;
  diaktifkan_pada?: string | null;
  dinonaktifkan_pada?: string | null;
  simpananPokokPaid?: boolean;
  simpananPokokPaidAt?: string;
  simpananPokokReceiptNumber?: string;
  [key: string]: any;
}

export interface AnggotaDocument {
  id: string;
  memberId: string;
  type: string;
  fileLocation: string;
  originalFilename: string;
  verificationStatus: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  verificationNotes?: string;
  uploadedBy: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface KeanggotaanVerificationRecord {
  id: string;
  memberId: string;
  stage: string;
  decision: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED';
  examinerId: string;
  notes?: string;
  verifiedAt?: string;
}

export interface AnggotaStatusHistory {
  id: string;
  memberId: string;
  previousStatus?: string;
  nextStatus: string;
  reason?: string;
  changedBy: string;
  createdAt: string;
}

