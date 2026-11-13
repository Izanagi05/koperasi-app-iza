// Domain Type Definitions: Authentication & Authorization

export type Role =
  | 'ketua'
  | 'sekretaris'
  | 'bendahara'
  | 'pengawas'
  | 'anggota'
  | 'calon_anggota';

export type PenggunaRole = Role;
export type UserRole = Role;

export type AnggotaStatus =
  | 'calon'
  | 'anggota'
  | 'PENDING_VERIFICATION'
  | 'PAYMENT_PENDING'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'menunggu_verifikasi'
  | 'menunggu_revisi'
  | 'menunggu_sp'
  | 'aktif'
  | 'keluar';

export type Permission =
  | 'members.view'
  | 'members.create'
  | 'members.update'
  | 'members.verify'
  | 'savings.view'
  | 'savings.create'
  | 'savings.update'
  | 'loans.view'
  | 'loans.create'
  | 'loans.review'
  | 'loans.approve'
  | 'loans.disburse'
  | 'loans.extend'
  | 'cash.view'
  | 'cash.create'
  | 'cash.update'
  | 'reports.view'
  | 'audit.view'
  | 'users.manage'
  | 'accounting.manage'
  | 'stock.manage'
  | 'shu.manage'
  | 'shu.approve'
  | 'content.manage'
  | 'settings.manage';

export interface AnggotaAccountProfile {
  id_anggota: number;
  nomor_anggota: string;
  nomor_register?: string;
  nama_lengkap: string;
  status_keanggotaan: string;
  nomor_telepon?: string | null;
  email?: string | null;
  alamat?: string | null;
  simpananPokokPaid?: boolean;
  simpananPokokStatus?: string;
  simpananPokokPaidAt?: string;
  total_simpanan_pokok?: number;
  level_akses?: number;
  [key: string]: any;
}

export interface Pengguna {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  avatarUrl?: string;
  memberId?: string;
  anggota?: AnggotaAccountProfile | null;
}
