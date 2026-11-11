import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import {
  IconSearch,
  IconShield,
  IconPlus,
  IconKey,
  IconCopy,
  IconCheck,
  IconUserPlus,
  IconEdit,
  IconTrash,
  IconUserCheck,
  IconMembers,
  IconEye,
} from '../../components/ui/Icons'
import { Officer, OfficerStatus, UserRole } from '../../types'

export const OfficerManagement: React.FC = () => {
  const {
    currentUser,
    officers,
    members,
    addOfficer,
    updateOfficer,
    resetOfficerPassword,
    toggleOfficerStatus,
    deleteOfficer,
  } = useApp()

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | OfficerStatus>('ALL')

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false)
  const [resetModalOfficer, setResetModalOfficer] = useState<Officer | null>(null)
  const [credentialSlipOfficer, setCredentialSlipOfficer] = useState<Officer | null>(null)
  const [editModalOfficer, setEditModalOfficer] = useState<Officer | null>(null)
  const [copiedSlip, setCopiedSlip] = useState(false)
  const [showSlipPassword, setShowSlipPassword] = useState(false)

  // Form states for Create New Officer
  const [createForm, setCreateForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    role: 'sekretaris' as 'ketua' | 'sekretaris' | 'bendahara' | 'pengawas',
    positionTitle: '',
    skNumber: 'SK-05/KOP-PMI/X/2026',
    termStartYear: 2023,
    termEndYear: 2028,
    initialPassword: 'PengurusAwal' + Math.floor(100 + Math.random() * 900) + '!',
    mustChangePassword: true,
    notes: '',
  })

  // Form states for Promote Member
  const [promoteForm, setPromoteForm] = useState({
    selectedMemberId: '',
    role: 'bendahara' as 'ketua' | 'sekretaris' | 'bendahara' | 'pengawas',
    positionTitle: 'Wakil Bendahara Operasional',
    skNumber: 'SK-06/KOP-PMI/X/2026',
    termStartYear: 2023,
    termEndYear: 2028,
    username: '',
    initialPassword: 'Pengurus' + Math.floor(1000 + Math.random() * 9000) + '#',
    mustChangePassword: true,
    notes: '',
  })

  // Form state for Reset Password
  const [newResetPassword, setNewResetPassword] = useState('')

  // KPI Calculations
  const totalOfficers = officers.length
  const activeOfficers = officers.filter((o) => o.status === 'ACTIVE').length
  const bendaharaCount = officers.filter((o) => o.role === 'bendahara' && o.status === 'ACTIVE').length
  const pengawasCount = officers.filter((o) => o.role === 'pengawas' && o.status === 'ACTIVE').length

  // Filtered officers
  const filteredOfficers = officers.filter((officer) => {
    const matchesSearch =
      officer.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      officer.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      officer.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      officer.positionTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      officer.skNumber.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesRole = roleFilter === 'ALL' || officer.role === roleFilter
    const matchesStatus = statusFilter === 'ALL' || officer.status === statusFilter

    return matchesSearch && matchesRole && matchesStatus
  })

  // Active members eligible for promotion (not already an officer)
  const eligibleMembers = members.filter(
    (m) => m.status === 'ACTIVE' && !officers.some((o) => o.memberId === m.id)
  )

  // Quick Random Password Generator
  const generateRandomPassword = () => {
    const prefixes = ['Amanah', 'Koperasi', 'Peduli', 'Migran', 'Berkah']
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)]
    const randomDigits = Math.floor(100 + Math.random() * 900)
    return `${randomPrefix}${randomDigits}!#`
  }

  // Handler: Submit Create New Officer
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!createForm.fullName.trim() || !createForm.username.trim()) return

    const newOfficerData: Omit<Officer, 'id' | 'appointedAt'> = {
      userId: `USR-OFF-${Date.now()}`,
      fullName: createForm.fullName.trim(),
      username: createForm.username.trim().toLowerCase(),
      email: createForm.email.trim() || `${createForm.username.trim().toLowerCase()}@koperasi.id`,
      phone: createForm.phone.trim() || `0812${Date.now().toString().slice(-8)}`,
      role: createForm.role,
      positionTitle: createForm.positionTitle.trim() || `Pengurus Bidang ${createForm.role.toUpperCase()}`,
      skNumber: createForm.skNumber.trim(),
      termStartYear: Number(createForm.termStartYear),
      termEndYear: Number(createForm.termEndYear),
      status: 'ACTIVE',
      initialPassword: createForm.initialPassword,
      mustChangePassword: createForm.mustChangePassword,
      appointedBy: currentUser.name,
      notes: createForm.notes.trim(),
    }

    addOfficer(newOfficerData)
    setIsCreateModalOpen(false)

    // Open Credential Slip for Immediate Handover
    const createdMock: Officer = {
      ...newOfficerData,
      id: `OFF-NEW`,
      appointedAt: new Date().toISOString().split('T')[0],
    }
    setCredentialSlipOfficer(createdMock)

    // Reset Form
    setCreateForm({
      fullName: '',
      username: '',
      email: '',
      phone: '',
      role: 'sekretaris',
      positionTitle: '',
      skNumber: 'SK-05/KOP-PMI/X/2026',
      termStartYear: 2023,
      termEndYear: 2028,
      initialPassword: generateRandomPassword(),
      mustChangePassword: true,
      notes: '',
    })
  }

  // Handler: Submit Promote Member
  const handlePromoteSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const targetMember = members.find((m) => m.id === promoteForm.selectedMemberId)
    if (!targetMember) return

    const username =
      promoteForm.username.trim() ||
      targetMember.fullName.toLowerCase().replace(/[^a-z0-9]/g, '') + '.kop'

    const newOfficerData: Omit<Officer, 'id' | 'appointedAt'> = {
      userId: targetMember.userId || `USR-PROM-${Date.now()}`,
      memberId: targetMember.id,
      fullName: targetMember.fullName,
      username: username.toLowerCase(),
      email: targetMember.email,
      phone: targetMember.phone,
      role: promoteForm.role,
      positionTitle: promoteForm.positionTitle.trim() || `Pengurus ${promoteForm.role}`,
      skNumber: promoteForm.skNumber.trim(),
      termStartYear: Number(promoteForm.termStartYear),
      termEndYear: Number(promoteForm.termEndYear),
      status: 'ACTIVE',
      initialPassword: promoteForm.initialPassword,
      mustChangePassword: promoteForm.mustChangePassword,
      appointedBy: currentUser.name,
      notes: promoteForm.notes.trim() || `Diangkat dari Anggota Aktif (${targetMember.memberNumber})`,
    }

    addOfficer(newOfficerData)
    setIsPromoteModalOpen(false)

    // Open Credential Slip
    const createdMock: Officer = {
      ...newOfficerData,
      id: `OFF-PROM`,
      appointedAt: new Date().toISOString().split('T')[0],
    }
    setCredentialSlipOfficer(createdMock)

    // Reset Form
    setPromoteForm({
      selectedMemberId: '',
      role: 'bendahara',
      positionTitle: 'Wakil Bendahara Operasional',
      skNumber: 'SK-06/KOP-PMI/X/2026',
      termStartYear: 2023,
      termEndYear: 2028,
      username: '',
      initialPassword: generateRandomPassword(),
      mustChangePassword: true,
      notes: '',
    })
  }

  // Handler: Submit Reset Password
  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetModalOfficer || !newResetPassword.trim()) return

    resetOfficerPassword(resetModalOfficer.id, newResetPassword.trim())
    const updatedOfficer: Officer = {
      ...resetModalOfficer,
      initialPassword: newResetPassword.trim(),
      mustChangePassword: true,
    }
    setResetModalOfficer(null)
    setCredentialSlipOfficer(updatedOfficer)
    setNewResetPassword('')
  }

  // Copy Slip to Clipboard
  const handleCopySlip = (officer: Officer) => {
    const textToCopy = `KOPERASI KONSUMEN DESA PEDULI BURUH MIGRAN INDRAMAYU
--------------------------------------------------------
SURAT PEMBERITAHUAN KREDENSIAL AKUN PENGURUS
--------------------------------------------------------
Nama Lengkap    : ${officer.fullName}
Nomenklatur     : ${officer.positionTitle}
Hak Akses (Role): ${officer.role.toUpperCase()}
Nomor SK        : ${officer.skNumber}
Masa Bakti      : Periode ${officer.termStartYear} - ${officer.termEndYear}

INFORMASI LOGIN:
Username        : ${officer.username}
Password Awal   : ${officer.initialPassword || '(Telah diganti mandiri)'}
Alamat Portal   : http://localhost:8443/login

PERHATIAN:
1. Akun ini memiliki kewenangan administratif resmi koperasi.
2. Wajib mengganti password saat login pertama kali.
3. Dilarang membagikan kredensial login kepada pihak lain.
--------------------------------------------------------
Diterbitkan oleh: ${currentUser.name} (Ketua Pengurus)`

    navigator.clipboard.writeText(textToCopy)
    setCopiedSlip(true)
    setTimeout(() => setCopiedSlip(false), 2500)
  }

  // Helper for role styling
  const getRoleBadge = (role: Officer['role']) => {
    switch (role) {
      case 'ketua':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            Ketua Pengurus
          </span>
        )
      case 'bendahara':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            Bendahara Keuangan
          </span>
        )
      case 'sekretaris':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
            Sekretaris Umum
          </span>
        )
      case 'pengawas':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-800 border border-purple-200">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-600" />
            Badan Pengawas
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-stone-100 text-stone-700 border border-stone-200">
            {role}
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* ─── Top Header Banner ─── */}
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-[#DCE3DE] shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold mb-2 border border-emerald-200/80">
            <IconShield size={13} className="text-emerald-700" />
            <span>Kewenangan Superadmin • Ketua Koperasi</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-black text-stone-900 tracking-tight">
            Manajemen Pengurus & Kredensial
          </h1>
          <p className="text-stone-500 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Kelola pengangkatan pengurus resmi Koperasi Konsumen Desa Peduli Buruh Migran Indramayu, penetapan nomor SK legal, penerbitan akun, serta pemberian kata sandi awal pengurus.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            onClick={() => {
              setPromoteForm((prev) => ({
                ...prev,
                initialPassword: generateRandomPassword(),
              }))
              setIsPromoteModalOpen(true)
            }}
            className="border-stone-300 text-stone-700 hover:bg-stone-50 h-10 px-4 active:scale-[0.98] font-bold text-xs"
          >
            <IconUserCheck size={16} className="mr-1.5 text-emerald-700" />
            Angkat dari Anggota
          </Button>

          <Button
            id="btn-tambah-pengurus"
            variant="primary"
            onClick={() => {
              setCreateForm((prev) => ({
                ...prev,
                initialPassword: generateRandomPassword(),
              }))
              setIsCreateModalOpen(true)
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/15 h-10 px-4 active:scale-[0.98] cursor-pointer text-xs"
          >
            <IconPlus size={16} className="mr-1.5" />
            Tambah Pengurus Baru
          </Button>
        </div>
      </div>

      {/* ─── KPI Executive Cards ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Pengurus</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <IconMembers size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-stone-900 tracking-tight">{totalOfficers}</div>
          <div className="text-xs text-stone-500 mt-1 font-medium">
            {activeOfficers} pengurus berstatus aktif
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Pimpinan & Sekretariat</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <IconShield size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-stone-900 tracking-tight">
            {officers.filter((o) => (o.role === 'ketua' || o.role === 'sekretaris') && o.status === 'ACTIVE').length}
          </div>
          <div className="text-xs text-stone-500 mt-1 font-medium">Ketua & Sekretaris Umum</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Pengelola Keuangan</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <IconKey size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-900 tracking-tight">{bendaharaCount}</div>
          <div className="text-xs text-stone-500 mt-1 font-medium">Bendahara Kas & Perbankan</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Badan Pengawas</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
              <IconShield size={18} />
            </div>
          </div>
          <div className="text-3xl font-black text-purple-900 tracking-tight">{pengawasCount}</div>
          <div className="text-xs text-stone-500 mt-1 font-medium">Pengawas Tata Kelola Koperasi</div>
        </div>
      </div>

      {/* ─── Search, Tabs & Filter Controls ─── */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <IconSearch size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, username, jabatan, atau nomor SK..."
              className="w-full pl-10 pr-4 h-10 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all placeholder:text-stone-400 bg-stone-50/50"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-stone-500 uppercase tracking-wider shrink-0">
              Status:
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-10 px-3 rounded-xl border border-stone-300 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="ALL">Semua Status</option>
              <option value="ACTIVE">Aktif (Bertugas)</option>
              <option value="INACTIVE">Nonaktif</option>
              <option value="DEMISIONER">Demisioner</option>
            </select>
          </div>
        </div>

        {/* Role Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-stone-100 pt-3">
          {(
            [
              { key: 'ALL', label: 'Semua Jabatan' },
              { key: 'ketua', label: 'Ketua Pengurus' },
              { key: 'sekretaris', label: 'Sekretariat' },
              { key: 'bendahara', label: 'Kebendaharaan' },
              { key: 'pengawas', label: 'Pengawas' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setRoleFilter(tab.key)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all duration-150 active:scale-[0.98] ${
                roleFilter === tab.key
                  ? 'bg-emerald-950 text-white shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Officers Table ─── */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base text-stone-900">Daftar Akun Pengurus Resmi</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Menampilkan {filteredOfficers.length} pengurus dari total {totalOfficers} akun terdaftar
            </p>
          </div>
        </div>

        {filteredOfficers.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              title="Tidak ada data pengurus ditemukan"
              description="Sesuaikan kata kunci pencarian atau filter peran jabatan yang dipilih."
              action={
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-sm"
                >
                  Tambah Pengurus Baru
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-stone-700">
              <thead className="bg-[#F8FAF7] text-xs font-bold text-stone-500 uppercase tracking-wider border-b border-stone-200">
                <tr>
                  <th className="px-6 py-4">Pengurus & Akun</th>
                  <th className="px-6 py-4">Nomenklatur & Peran</th>
                  <th className="px-6 py-4">Legalitas SK & Periode</th>
                  <th className="px-6 py-4">Kredensial Awal</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi Manajemen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 font-medium">
                {filteredOfficers.map((officer) => (
                  <tr key={officer.id} className="hover:bg-stone-50/60 transition-colors">
                    {/* Column: Officer Info */}
                    <td className="px-6 py-4.5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-stone-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0 border border-stone-200 text-xs shadow-2xs">
                          {officer.fullName
                            .split(' ')
                            .map((n) => n[0])
                            .slice(0, 2)
                            .join('')}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-stone-900 text-sm flex items-center gap-2">
                            <span>{officer.fullName}</span>
                            {officer.memberId && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Anggota
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-stone-500 font-mono mt-0.5 flex items-center gap-1.5 flex-wrap">
                            <span>@{officer.username}</span>
                            <span className="text-stone-300">•</span>
                            <span>{officer.email || officer.phone || 'No kontak'}</span>
                          </div>
                          <div className="text-[11px] text-stone-400 mt-1">
                            Diangkat: {officer.appointedAt || '17 Mei 2023'} oleh {officer.appointedBy}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Column: Position Title & Role */}
                    <td className="px-6 py-4.5">
                      <div className="font-semibold text-stone-900 text-sm">
                        {officer.positionTitle}
                      </div>
                      <div className="mt-1.5">{getRoleBadge(officer.role)}</div>
                    </td>

                    {/* Column: SK & Period */}
                    <td className="px-6 py-4.5">
                      <span className="text-xs font-mono font-semibold text-stone-800 bg-stone-100/80 px-2 py-0.5 rounded border border-stone-200 inline-block">
                        {officer.skNumber}
                      </span>
                      <div className="text-xs text-stone-500 mt-1.5 font-medium">
                        Periode: <strong className="text-stone-700">{officer.termStartYear} – {officer.termEndYear}</strong>
                      </div>
                    </td>

                    {/* Column: Initial Password & Credentials */}
                    <td className="px-6 py-4.5">
                      <div className="space-y-1.5">
                        <button
                          onClick={() => setCredentialSlipOfficer(officer)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200/90 hover:bg-emerald-100 text-xs font-bold transition-all shadow-2xs active:scale-[0.98] cursor-pointer"
                          title="Buka slip kredensial resmi & salin info login"
                        >
                          <IconKey size={13} className="text-emerald-700" />
                          <span>Slip Kredensial</span>
                        </button>
                        {officer.mustChangePassword ? (
                          <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Wajib ganti password awal</span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                            <IconCheck size={12} />
                            <span>Password telah aktif</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Column: Status */}
                    <td className="px-6 py-4.5">
                      <Badge
                        variant={
                          officer.status === 'ACTIVE'
                            ? 'success'
                            : officer.status === 'DEMISIONER'
                            ? 'warning'
                            : 'neutral'
                        }
                        size="sm"
                      >
                        {officer.status === 'ACTIVE'
                          ? 'Aktif'
                          : officer.status === 'DEMISIONER'
                          ? 'Demisioner'
                          : 'Nonaktif'}
                      </Badge>
                    </td>

                    {/* Column: Actions */}
                    <td className="px-6 py-4.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {/* Reset Password Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setResetModalOfficer(officer)
                            setNewResetPassword(generateRandomPassword())
                          }}
                          className="h-8 px-2.5 rounded-lg border border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100 text-xs font-bold transition-all flex items-center gap-1 shadow-2xs active:scale-[0.98] cursor-pointer"
                          title="Reset Password Awal Pengurus"
                        >
                          <IconKey size={13} className="text-amber-700" />
                          <span>Reset PW</span>
                        </button>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => setEditModalOfficer(officer)}
                          className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 text-xs font-medium transition-all shadow-2xs active:scale-[0.98] cursor-pointer flex items-center gap-1"
                          title="Edit Data SK & Jabatan"
                        >
                          <IconEdit size={13} />
                          <span>Edit</span>
                        </button>

                        {/* Toggle Active / Inactive Status */}
                        <button
                          type="button"
                          onClick={() => toggleOfficerStatus(officer.id)}
                          className={`h-8 px-2.5 rounded-lg border text-xs font-medium transition-all shadow-2xs active:scale-[0.98] cursor-pointer flex items-center gap-1 ${
                            officer.status === 'ACTIVE'
                              ? 'border-rose-200 bg-rose-50/60 text-rose-700 hover:bg-rose-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                          title={officer.status === 'ACTIVE' ? 'Nonaktifkan Pengurus' : 'Aktifkan Kembali Pengurus'}
                        >
                          <span>{officer.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ─── MODAL 1: Tambah Pengurus Baru ─── */}
      {isCreateModalOpen && (
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title="Tambah Akun Pengurus Baru (Kredensial Awal)"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-emerald-900 text-xs leading-relaxed">
              <strong>Kewenangan Ketua (Superadmin):</strong> Menambahkan pengurus koperasi baru dengan hak akses sistem terproteksi dan menerbitkan kata sandi awal serah terima.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nama Lengkap & Gelar *
                </label>
                <input
                  id="input-officer-fullname"
                  type="text"
                  required
                  value={createForm.fullName}
                  onChange={(e) => {
                    const name = e.target.value
                    setCreateForm((prev) => ({
                      ...prev,
                      fullName: name,
                      username: prev.username || name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) + '.kop',
                    }))
                  }}
                  placeholder="Contoh: Drs. H. Bambang Soedirman, M.M."
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Username Akun Login *
                </label>
                <input
                  id="input-officer-username"
                  type="text"
                  required
                  value={createForm.username}
                  onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                  placeholder="Contoh: bambang.ketua"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Email Resmi / Pribadi
                </label>
                <input
                  id="input-officer-email"
                  type="email"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="pengurus@koperasi-berkah.id"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  No. HP / WhatsApp
                </label>
                <input
                  id="input-officer-phone"
                  type="tel"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="081234567890"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Hak Akses Sistem (Peran) *
                </label>
                <select
                  id="select-officer-role"
                  value={createForm.role}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      role: e.target.value as any,
                      positionTitle:
                        e.target.value === 'bendahara'
                          ? 'Bendahara Kas & Perbankan'
                          : e.target.value === 'sekretaris'
                          ? 'Sekretaris Umum'
                          : e.target.value === 'pengawas'
                          ? 'Ketua Badan Pengawas'
                          : 'Ketua Pengurus',
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                >
                  <option value="sekretaris">Sekretaris (Verifikasi Berkas Fisik & KTP)</option>
                  <option value="bendahara">Bendahara (Kas, Simpanan, & Pencairan Pinjaman)</option>
                  <option value="pengawas">Pengawas (Audit Trail & Laporan RAT)</option>
                  <option value="ketua">Ketua (Superadmin & Persetujuan Pinjaman)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomenklatur Jabatan Resmi *
                </label>
                <input
                  type="text"
                  required
                  value={createForm.positionTitle}
                  onChange={(e) => setCreateForm({ ...createForm, positionTitle: e.target.value })}
                  placeholder="Contoh: Bendahara Kas & Bank"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomor SK / Berita Acara *
                </label>
                <input
                  type="text"
                  required
                  value={createForm.skNumber}
                  onChange={(e) => setCreateForm({ ...createForm, skNumber: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Mulai Periode (Tahun) *
                </label>
                <input
                  type="number"
                  required
                  value={createForm.termStartYear}
                  onChange={(e) => setCreateForm({ ...createForm, termStartYear: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Akhir Periode (Tahun) *
                </label>
                <input
                  type="number"
                  required
                  value={createForm.termEndYear}
                  onChange={(e) => setCreateForm({ ...createForm, termEndYear: Number(e.target.value) })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Kredensial Awal Section */}
            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <IconKey size={14} className="text-amber-600" />
                  Password Awal Sementara (Untuk Serah Terima)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setCreateForm((prev) => ({
                      ...prev,
                      initialPassword: generateRandomPassword(),
                    }))
                  }
                  className="text-xs text-emerald-700 font-bold hover:underline"
                >
                  Acak Password
                </button>
              </div>

              <input
                id="input-officer-password"
                type="text"
                required
                value={createForm.initialPassword}
                onChange={(e) => setCreateForm({ ...createForm, initialPassword: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold text-emerald-950"
              />

              <label className="flex items-center gap-2 cursor-pointer text-xs text-stone-700 font-medium">
                <input
                  type="checkbox"
                  checked={createForm.mustChangePassword}
                  onChange={(e) => setCreateForm({ ...createForm, mustChangePassword: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-stone-300"
                />
                Wajibkan pengurus mengganti password ini saat login pertama kali
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Catatan Tugas / Pembagian Kerja
              </label>
              <textarea
                rows={2}
                value={createForm.notes}
                onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                placeholder="Penanggung jawab urusan operasional, legalitas, atau keuangan..."
                className="w-full p-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="h-10 px-4 active:scale-[0.98]"
              >
                Batal
              </Button>
              <Button
                id="btn-submit-officer"
                variant="primary"
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-10 px-5 active:scale-[0.98]"
              >
                Simpan & Terbitkan Kredensial
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL 2: Angkat dari Anggota Aktif ─── */}
      {isPromoteModalOpen && (
        <Modal
          isOpen={isPromoteModalOpen}
          onClose={() => setIsPromoteModalOpen(false)}
          title="Promosikan Anggota Aktif Menjadi Pengurus"
        >
          <form onSubmit={handlePromoteSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-900 text-xs leading-relaxed">
              <strong>Sinergi Keanggotaan:</strong> Mengangkat anggota terdaftar menjadi pengurus akan menautkan nomor anggota ({eligibleMembers.length} anggota memenuhi syarat) ke struktur kepengurusan tanpa menghilangkan riwayat simpanan pokok/wajib.
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Pilih Anggota Aktif *
              </label>
              <select
                required
                value={promoteForm.selectedMemberId}
                onChange={(e) => {
                  const mId = e.target.value
                  const m = members.find((x) => x.id === mId)
                  setPromoteForm((prev) => ({
                    ...prev,
                    selectedMemberId: mId,
                    username: m
                      ? m.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) + '.kop'
                      : '',
                  }))
                }}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              >
                <option value="">-- Pilih Anggota Aktif Koperasi --</option>
                {eligibleMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.memberNumber}) • NIK: {m.nik}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Jabatan Kepengurusan *
                </label>
                <select
                  value={promoteForm.role}
                  onChange={(e) =>
                    setPromoteForm({
                      ...promoteForm,
                      role: e.target.value as any,
                      positionTitle:
                        e.target.value === 'bendahara'
                          ? 'Bendahara Operasional'
                          : e.target.value === 'sekretaris'
                          ? 'Sekretaris II'
                          : e.target.value === 'pengawas'
                          ? 'Anggota Badan Pengawas'
                          : 'Wakil Ketua',
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                >
                  <option value="bendahara">Bendahara (Keuangan & Pencairan)</option>
                  <option value="sekretaris">Sekretaris (Administrasi Anggota)</option>
                  <option value="pengawas">Pengawas (Kepatuhan & Pengawasan)</option>
                  <option value="ketua">Ketua Pengurus</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomenklatur Jabatan *
                </label>
                <input
                  type="text"
                  required
                  value={promoteForm.positionTitle}
                  onChange={(e) => setPromoteForm({ ...promoteForm, positionTitle: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Username Login Baru *
                </label>
                <input
                  type="text"
                  required
                  value={promoteForm.username}
                  onChange={(e) => setPromoteForm({ ...promoteForm, username: e.target.value })}
                  placeholder="username.pengurus"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomor SK Pengangkatan *
                </label>
                <input
                  type="text"
                  required
                  value={promoteForm.skNumber}
                  onChange={(e) => setPromoteForm({ ...promoteForm, skNumber: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <IconKey size={14} className="text-amber-600" />
                  Password Awal Pengurus
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setPromoteForm((prev) => ({
                      ...prev,
                      initialPassword: generateRandomPassword(),
                    }))
                  }
                  className="text-xs text-emerald-700 font-bold hover:underline"
                >
                  Acak Password
                </button>
              </div>

              <input
                type="text"
                required
                value={promoteForm.initialPassword}
                onChange={(e) => setPromoteForm({ ...promoteForm, initialPassword: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono bg-white font-bold text-emerald-950 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />

              <label className="flex items-center gap-2 cursor-pointer text-xs text-stone-700 font-medium">
                <input
                  type="checkbox"
                  checked={promoteForm.mustChangePassword}
                  onChange={(e) => setPromoteForm({ ...promoteForm, mustChangePassword: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-stone-300"
                />
                Wajibkan anggota mengganti password ini saat login panel pengurus
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsPromoteModalOpen(false)}
                className="h-10 px-4 active:scale-[0.98]"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                disabled={!promoteForm.selectedMemberId}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-10 px-5 active:scale-[0.98] disabled:opacity-50"
              >
                Angkat & Buat Akun Pengurus
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL 3: Reset Password Awal Pengurus ─── */}
      {resetModalOfficer && (
        <Modal
          isOpen={!!resetModalOfficer}
          onClose={() => setResetModalOfficer(null)}
          title="Reset Password Awal Pengurus"
        >
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed space-y-1">
              <div className="font-bold">Konfirmasi Reset Kata Sandi:</div>
              <div>Pengurus: <strong>{resetModalOfficer.fullName}</strong> (@{resetModalOfficer.username})</div>
              <div>Jabatan: {resetModalOfficer.positionTitle} ({resetModalOfficer.role})</div>
              <div className="text-amber-800 text-[11px] pt-1">
                Password baru akan diterbitkan dan status akun diatur menjadi <em>Wajib Ganti Password</em> pada sesi berikutnya.
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-stone-700">
                  Password Awal Baru *
                </label>
                <button
                  type="button"
                  onClick={() => setNewResetPassword(generateRandomPassword())}
                  className="text-xs text-emerald-700 font-bold hover:underline"
                >
                  Acak Password
                </button>
              </div>
              <input
                type="text"
                required
                value={newResetPassword}
                onChange={(e) => setNewResetPassword(e.target.value)}
                placeholder="Masukkan kata sandi baru"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-mono font-bold text-stone-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => setResetModalOfficer(null)}
                className="h-10 px-4 active:scale-[0.98]"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold h-10 px-5 active:scale-[0.98]"
              >
                Reset & Tampilkan Slip
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── MODAL 4: Slip Serah Terima Kredensial Pengurus ─── */}
      {credentialSlipOfficer && (
        <Modal
          isOpen={!!credentialSlipOfficer}
          onClose={() => {
            setCredentialSlipOfficer(null)
            setShowSlipPassword(false)
          }}
          title="Slip Serah Terima Kredensial Pengurus"
        >
          <div className="space-y-4">
            {/* Certificate Style Box */}
            <div className="p-5 rounded-2xl bg-gradient-to-b from-stone-900 to-[#091510] text-stone-100 border border-emerald-900/60 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl" />

              <div className="flex items-center gap-3 border-b border-white/10 pb-3 mb-4">
                <img
                  src="/assets/logo.png"
                  alt="Logo"
                  className="w-9 h-9 object-contain bg-white rounded-lg p-0.5"
                />
                <div>
                  <div className="font-extrabold text-xs text-white uppercase tracking-wider">
                    Koperasi Buruh Migran Indramayu
                  </div>
                  <div className="text-[10px] text-emerald-400 font-mono">
                    SURAT KREDENSIAL RESMI • AKUN PENGURUS
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-stone-400">Nama Pengurus:</span>
                  <span className="font-bold text-white text-right">{credentialSlipOfficer.fullName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-stone-400">Jabatan:</span>
                  <span className="font-semibold text-emerald-300 text-right">{credentialSlipOfficer.positionTitle}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-stone-400">Nomor SK:</span>
                  <span className="font-mono text-stone-200">{credentialSlipOfficer.skNumber}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-stone-400">Periode Jabatan:</span>
                  <span className="font-medium text-stone-200">
                    {credentialSlipOfficer.termStartYear} – {credentialSlipOfficer.termEndYear}
                  </span>
                </div>

                <div className="pt-2">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-stone-400">Username Login:</span>
                      <span className="font-mono font-bold text-white bg-black/40 px-2 py-0.5 rounded">
                        {credentialSlipOfficer.username}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-stone-400">Password Awal:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-emerald-400 bg-black/40 px-2 py-0.5 rounded">
                          {showSlipPassword
                            ? credentialSlipOfficer.initialPassword || '(Telah Diperbarui)'
                            : '••••••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowSlipPassword(!showSlipPassword)}
                          className="text-stone-400 hover:text-white"
                          title="Lihat / Sembunyikan Password"
                        >
                          <IconEye size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-stone-400">
                      <span>URL Portal:</span>
                      <span className="font-mono text-emerald-300">http://localhost:8443/login</span>
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-amber-300/90 pt-1 leading-relaxed">
                  * Catatan: Pengurus diwajibkan segera mengganti password awal pada saat pertama kali login.
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCredentialSlipOfficer(null)
                  setShowSlipPassword(false)
                }}
                className="h-10 px-4 active:scale-[0.98]"
              >
                Tutup
              </Button>

              <Button
                variant="primary"
                onClick={() => handleCopySlip(credentialSlipOfficer)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-10 px-5 active:scale-[0.98]"
              >
                {copiedSlip ? (
                  <>
                    <IconCheck size={16} className="mr-1.5" />
                    Tersalin ke Clipboard!
                  </>
                ) : (
                  <>
                    <IconCopy size={16} className="mr-1.5" />
                    Salin Teks Kredensial
                  </>
                )}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ─── MODAL 5: Edit Data Jabatan & SK ─── */}
      {editModalOfficer && (
        <Modal
          isOpen={!!editModalOfficer}
          onClose={() => setEditModalOfficer(null)}
          title="Edit Data Jabatan & Legalitas SK"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault()
              updateOfficer(editModalOfficer.id, {
                fullName: editModalOfficer.fullName,
                positionTitle: editModalOfficer.positionTitle,
                skNumber: editModalOfficer.skNumber,
                termStartYear: editModalOfficer.termStartYear,
                termEndYear: editModalOfficer.termEndYear,
                status: editModalOfficer.status,
                notes: editModalOfficer.notes,
              })
              setEditModalOfficer(null)
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nama Lengkap & Gelar
              </label>
              <input
                type="text"
                required
                value={editModalOfficer.fullName}
                onChange={(e) =>
                  setEditModalOfficer({ ...editModalOfficer, fullName: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nomenklatur Jabatan Resmi
              </label>
              <input
                type="text"
                required
                value={editModalOfficer.positionTitle}
                onChange={(e) =>
                  setEditModalOfficer({ ...editModalOfficer, positionTitle: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomor SK
                </label>
                <input
                  type="text"
                  required
                  value={editModalOfficer.skNumber}
                  onChange={(e) =>
                    setEditModalOfficer({ ...editModalOfficer, skNumber: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Mulai Periode
                </label>
                <input
                  type="number"
                  required
                  value={editModalOfficer.termStartYear}
                  onChange={(e) =>
                    setEditModalOfficer({
                      ...editModalOfficer,
                      termStartYear: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Akhir Periode
                </label>
                <input
                  type="number"
                  required
                  value={editModalOfficer.termEndYear}
                  onChange={(e) =>
                    setEditModalOfficer({
                      ...editModalOfficer,
                      termEndYear: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Status Kepengurusan
              </label>
              <select
                value={editModalOfficer.status}
                onChange={(e) =>
                  setEditModalOfficer({
                    ...editModalOfficer,
                    status: e.target.value as OfficerStatus,
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              >
                <option value="ACTIVE">ACTIVE (Aktif Bertugas)</option>
                <option value="INACTIVE">INACTIVE (Nonaktif Sementara)</option>
                <option value="DEMISIONER">DEMISIONER (Telah Selesai Masa Bakti)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Catatan Penugasan
              </label>
              <textarea
                rows={2}
                value={editModalOfficer.notes || ''}
                onChange={(e) =>
                  setEditModalOfficer({ ...editModalOfficer, notes: e.target.value })
                }
                className="w-full p-3 rounded-xl border border-stone-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => setEditModalOfficer(null)}
                className="h-10 px-4 active:scale-[0.98]"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-10 px-5 active:scale-[0.98]"
              >
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
