// Role-Based Access Control (RBAC) Architecture
// Matrix definition as specified in PRD.md & architecture.md

import { UserRole, Permission } from '../types'

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  ketua: [
    'members.view',
    'members.create',
    'members.update',
    'members.verify',
    'savings.view',
    'savings.create',
    'savings.update',
    'loans.view',
    'loans.create',
    'loans.review',
    'loans.approve',
    'loans.disburse',
    'loans.extend',
    'cash.view',
    'cash.create',
    'cash.update',
    'reports.view',
    'audit.view',
    'users.manage',
    'inventory.view',
    'inventory.manage',
    'cms.manage',
    'officers.view',
    'officers.create',
    'officers.edit',
    'officers.delete',
    'officers.reset_password',
  ],
  bendahara: [
    'members.view', // Read-only member list
    'savings.view',
    'savings.create',
    'savings.update',
    'loans.view',
    'loans.disburse', // Pencairan pinjaman
    'loans.extend', // Pencatatan fee perpanjangan
    'cash.view',
    'cash.create',
    'cash.update',
    'reports.view',
    'audit.view',
    'inventory.view',
    'inventory.manage',
  ],
  sekretaris: [
    'members.view',
    'members.create',
    'members.update',
    'members.verify', // Verifikasi pendaftaran fisik anggota
    'savings.view', // Read-only
    'loans.view',
    'loans.create',
    'loans.review',
    'loans.approve', // Persetujuan administrasi pinjaman
    'reports.view',
    'audit.view',
    'inventory.view',
    'inventory.manage',
    'cms.manage',
  ],
  pengawas: [
    // Read-Only Monitoring Access
    'members.view',
    'savings.view',
    'loans.view',
    'cash.view',
    'reports.view',
    'audit.view',
    'inventory.view',
  ],
  anggota: [
    // Own data access only (handled at service/view layer)
    'savings.view',
    'loans.view',
    'loans.create',
    'reports.view',
  ],
  calon_anggota: [
    // Public profile & registration status
  ],
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}

export function getRoleBadgeLabel(role: UserRole): { label: string; color: string; desc: string } {
  switch (role) {
    case 'ketua':
      return {
        label: 'Ketua (Super Admin)',
        color: 'bg-emerald-900 text-emerald-100 border-emerald-700',
        desc: 'Akses Penuh Seluruh Sistem & Pengaturan',
      }
    case 'bendahara':
      return {
        label: 'Bendahara',
        color: 'bg-amber-900 text-amber-100 border-amber-700',
        desc: 'Pengelola Keuangan, Simpanan, Kas & Pencairan',
      }
    case 'sekretaris':
      return {
        label: 'Sekretaris',
        color: 'bg-teal-900 text-teal-100 border-teal-700',
        desc: 'Administrasi Anggota, Verifikasi & Pengajuan Pinjaman',
      }
    case 'pengawas':
      return {
        label: 'Pengawas (Read-Only)',
        color: 'bg-slate-800 text-slate-200 border-slate-600',
        desc: 'Pemantauan Transparansi & Audit Koperasi',
      }
    case 'anggota':
      return {
        label: 'Anggota Aktif',
        color: 'bg-green-800 text-green-100 border-green-600',
        desc: 'Akses Tabungan Pribadi & Pengajuan Pinjaman',
      }
    case 'calon_anggota':
      return {
        label: 'Calon Anggota',
        color: 'bg-stone-800 text-stone-200 border-stone-600',
        desc: 'Menunggu Verifikasi Berkas Fisik & Pembayaran Simpanan Pokok',
      }
  }
}
