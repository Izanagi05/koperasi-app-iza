import React, { createContext, useContext, useState, useEffect } from 'react'
import { useLoading } from './LoadingContext'
import {
  cmsApi,
  authApi,
  membersApi,
  savingsApi,
  loansApi,
  paymentsApi,
  cashApi,
  inventoryApi,
  auditLogsApi,
  officersApi,
  clearAuthToken,
} from '../services/api'

import {
  Member,
  SavingsTransaction,
  Loan,
  CashTransaction,
  CashTransactionCategory,
  AuditLog,
  User,
  UserRole,
  InventoryItem,
  CmsContent,
  InstallmentPayment,
  PaymentMethod,
  Officer,
} from '../types'
import { COOPERATIVE_RULES } from '../constants/rules'
import { RawMemberExcelRow } from '../services/excelMemberImporter'
import {
  calculateMonthlyInstallment,
  calculateTotalAdminFees,
  generateLoanPeriods,
  generateInstallments,
  executeLoanPeriodExtension,
} from '../services/loanCalculator'

// --- INITIAL MOCK DATA ---
const INITIAL_USERS: Record<UserRole, User> = {
  ketua: {
    id: 'USR-KETUA-01',
    name: 'Drs. H. Bambang Soedirman, M.M.',
    email: 'ketua@koperasi-berkah.id',
    phone: '081234567890',
    role: 'ketua',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop&crop=face',
  },
  bendahara: {
    id: 'USR-BEND-01',
    name: 'Hj. Nurul Hidayati, S.E.',
    email: 'bendahara@koperasi-berkah.id',
    phone: '081398765432',
    role: 'bendahara',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&h=120&fit=crop&crop=face',
  },
  sekretaris: {
    id: 'USR-SEKR-01',
    name: 'Ahmad Fauzi, S.Kom.',
    email: 'sekretaris@koperasi-berkah.id',
    phone: '081512344321',
    role: 'sekretaris',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&crop=face',
  },
  pengawas: {
    id: 'USR-WAS-01',
    name: 'Prof. Ir. Suyanto, Ph.D.',
    email: 'pengawas@koperasi-berkah.id',
    phone: '081122334455',
    role: 'pengawas',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=face',
  },
  anggota: {
    id: 'USR-AGT-01',
    name: 'Budi Santoso',
    email: 'budi.santoso@email.com',
    phone: '081288990011',
    role: 'anggota',
    memberId: 'MEM-001',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&crop=face',
  },
  calon_anggota: {
    id: 'USR-CALON-01',
    name: 'Dimas Prayoga',
    email: 'dimas.prayoga@email.com',
    phone: '087811223344',
    role: 'calon_anggota',
    memberId: 'MEM-004',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop&crop=face',
  },
}

const INITIAL_MEMBERS: Member[] = [
  {
    id: 'MEM-001',
    memberNumber: 'AGT-2024-001',
    userId: 'USR-AGT-01',
    fullName: 'Budi Santoso',
    nik: '3171012304850001',
    email: 'budi.santoso@email.com',
    phone: '081288990011',
    address: 'Jl. Melati Raya No. 45, Tebet, Jakarta Selatan',
    occupation: 'Wiraswasta Kuliner',
    birthDate: '1985-04-23',
    birthPlace: 'Jakarta',
    gender: 'Laki-laki',
    status: 'ACTIVE',
    registrationDate: '2024-01-15',
    verifiedAt: '2024-01-18',
    verifiedBy: 'Ahmad Fauzi, S.Kom. (Sekretaris)',
    activatedAt: '2024-01-18',
    simpananPokokPaid: true,
    simpananPokokPaidAt: '2024-01-18',
    simpananPokokReceiptNumber: 'SP-2024-001',
    simpananPokokPaidAmount: 1_000_000,
    simpananPokokStatus: 'PAID_FULL',
    isLoanFeatureUnlocked: true,
  },
  {
    id: 'MEM-002',
    memberNumber: 'AGT-2024-002',
    userId: 'USR-AGT-02',
    fullName: 'Siti Rahmawati',
    nik: '3171025509900003',
    email: 'siti.rahma@email.com',
    phone: '081377889922',
    address: 'Jl. Kenanga Indah No. 12, Kebayoran Baru, Jakarta Selatan',
    occupation: 'Pegawai Swasta',
    birthDate: '1990-09-15',
    birthPlace: 'Bandung',
    gender: 'Perempuan',
    status: 'ACTIVE',
    registrationDate: '2024-02-10',
    verifiedAt: '2024-02-12',
    verifiedBy: 'Ahmad Fauzi, S.Kom. (Sekretaris)',
    activatedAt: '2024-02-12',
    simpananPokokPaid: true,
    simpananPokokPaidAt: '2024-02-12',
    simpananPokokReceiptNumber: 'SP-2024-002',
    simpananPokokPaidAmount: 1_000_000,
    simpananPokokStatus: 'PAID_FULL',
    isLoanFeatureUnlocked: true,
  },
  {
    id: 'MEM-003',
    memberNumber: 'AGT-2024-003',
    userId: 'USR-AGT-03',
    fullName: 'Hendra Setiawan',
    nik: '3171031102880005',
    email: 'hendra.s@email.com',
    phone: '081266554433',
    address: 'Jl. Pahlawan Karya No. 8, Rawamangun, Jakarta Timur',
    occupation: 'Pedagang Kelontong',
    birthDate: '1988-02-11',
    birthPlace: 'Surabaya',
    gender: 'Laki-laki',
    status: 'ACTIVE',
    registrationDate: '2024-03-01',
    verifiedAt: '2024-03-03',
    verifiedBy: 'Ahmad Fauzi, S.Kom. (Sekretaris)',
    activatedAt: '2024-03-03',
    simpananPokokPaid: true,
    simpananPokokPaidAt: '2024-03-03',
    simpananPokokReceiptNumber: 'SP-2024-003',
    simpananPokokPaidAmount: 1_000_000,
    simpananPokokStatus: 'PAID_FULL',
    isLoanFeatureUnlocked: true,
  },
  {
    id: 'MEM-004',
    memberNumber: 'CALON-2026-004',
    userId: 'USR-CALON-01',
    fullName: 'Dimas Prayoga',
    nik: '3171041907950007',
    email: 'dimas.prayoga@email.com',
    phone: '087811223344',
    address: 'Jl. Cempaka Putih Tengah No. 20, Jakarta Pusat',
    occupation: 'Guru Honorer',
    birthDate: '1995-07-19',
    birthPlace: 'Semarang',
    gender: 'Laki-laki',
    status: 'PENDING_VERIFICATION',
    registrationDate: '2026-09-27',
    simpananPokokPaid: false,
    simpananPokokPaidAmount: 0,
    simpananPokokStatus: 'UNPAID',
    isLoanFeatureUnlocked: false,
  },
  {
    id: 'MEM-005',
    memberNumber: 'CALON-2026-005',
    userId: 'USR-CALON-02',
    fullName: 'Rina Kartika',
    nik: '3171056301930009',
    email: 'rina.kartika@email.com',
    phone: '085699887766',
    address: 'Jl. Danau Sunter Utara No. 15, Jakarta Utara',
    occupation: 'Desainer Grafis',
    birthDate: '1993-01-23',
    birthPlace: 'Jakarta',
    gender: 'Perempuan',
    ktpImage: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=600&fit=crop',
    status: 'PAYMENT_PENDING',
    registrationDate: '2026-09-25',
    verifiedAt: '2026-09-27',
    verifiedBy: 'Ahmad Fauzi, S.Kom. (Sekretaris)',
    simpananPokokPaid: false,
    simpananPokokPaidAmount: 0,
    simpananPokokStatus: 'UNPAID',
    isLoanFeatureUnlocked: false,
  },
  {
    id: 'MEM-006',
    memberNumber: 'AGT-2024-006',
    userId: 'USR-AGT-06',
    fullName: 'Dewi Anggraini',
    nik: '3171064508920002',
    email: 'dewi.a@email.com',
    phone: '081299887711',
    address: 'Jl. Pasar Minggu No. 44, Jakarta Selatan',
    occupation: 'Pedagang Pakaian',
    birthDate: '1992-08-14',
    birthPlace: 'Solo',
    gender: 'Perempuan',
    status: 'ACTIVE',
    registrationDate: '2024-04-10',
    verifiedAt: '2024-04-12',
    verifiedBy: 'Ahmad Fauzi, S.Kom. (Sekretaris)',
    activatedAt: '2024-04-12',
    simpananPokokPaid: true,
    simpananPokokPaidAmount: 500_000,
    simpananPokokStatus: 'PARTIAL_500K',
    isLoanFeatureUnlocked: true,
    simpananPokokPaidAt: '2024-04-12',
    simpananPokokReceiptNumber: 'SP-2024-006',
  },
]

const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'INV-001',
    itemCode: 'AST-ELK-001',
    name: 'Laptop ASUS ExpertBook B1 (Operasional Kantor)',
    category: 'ELEKTRONIK',
    quantity: 2,
    unit: 'Unit',
    condition: 'BAIK',
    purchasePrice: 9_500_000,
    purchaseDate: '2023-05-10',
    location: 'Ruang Sekretariat',
    pic: 'Ahmad Fauzi, S.Kom.',
    notes: 'Digunakan untuk input data dan sistem pelayanan.',
  },
  {
    id: 'INV-002',
    itemCode: 'AST-ELK-002',
    name: 'Printer All-in-One Epson EcoTank L3210',
    category: 'ELEKTRONIK',
    quantity: 1,
    unit: 'Unit',
    condition: 'BAIK',
    purchasePrice: 2_650_000,
    purchaseDate: '2023-06-15',
    location: 'Ruang Bendahara',
    pic: 'Hj. Nurul Hidayati, S.E.',
    notes: 'Pencetakan bukti kas dan laporan bulanan.',
  },
  {
    id: 'INV-003',
    itemCode: 'AST-FUR-001',
    name: 'Meja Rapat Kayu Jati & 8 Kursi Putar',
    category: 'FURNITUR',
    quantity: 1,
    unit: 'Set',
    condition: 'BAIK',
    purchasePrice: 8_200_000,
    purchaseDate: '2022-11-20',
    location: 'Ruang Rapat Utama',
    pic: 'Drs. H. Bambang Soedirman, M.M.',
    notes: 'Aset rapat pengurus dan RAT.',
  },
  {
    id: 'INV-004',
    itemCode: 'AST-FUR-002',
    name: 'Lemari Arsip Besi 4 Laci Lion Metal',
    category: 'FURNITUR',
    quantity: 2,
    unit: 'Unit',
    condition: 'RUSAK_RINGAN',
    purchasePrice: 3_100_000,
    purchaseDate: '2022-08-05',
    location: 'Gudang Arsip Dokumen',
    pic: 'Ahmad Fauzi, S.Kom.',
    notes: 'Kunci laci ke-3 agak macet, masih dapat digunakan.',
  },
  {
    id: 'INV-005',
    itemCode: 'AST-KND-001',
    name: 'Sepeda Motor Honda Beat ESP Operasional',
    category: 'KENDARAAN',
    quantity: 1,
    unit: 'Unit',
    condition: 'BAIK',
    purchasePrice: 17_800_000,
    purchaseDate: '2023-02-18',
    location: 'Area Parkir Kantor',
    pic: 'Ahmad Fauzi, S.Kom.',
    notes: 'Keperluan dinas luar verifikasi fisik dan bank.',
  },
]

const INITIAL_CMS: CmsContent = {
  logoUrl: '/assets/logo.png',
  hero: {
    badge: 'Koperasi Konsumen Berizin Akta No. 29/2023',
    titleLine1: 'Koperasi Peduli',
    titleHighlight: 'BURUH MIGRAN',
    titleLine2: 'INDRAMAYU.',
    description: 'Wadah ekonomi bersama berlandaskan Pancasila, UUD 1945, dan asas kekeluargaan untuk meningkatkan kesejahteraan purna PMI, keluarga, dan masyarakat desa secara berkelanjutan.',
    ctaText: 'Daftar Calon Anggota',
    imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop&crop=top&auto=format',
    memberCountBadge: '500+ Anggota Aktif',
    taglineBadge: 'Pemberdayaan Purna PMI & Desa',
    headline: 'Wadah Ekonomi Bersama Purna PMI & Komunitas Desa Indramayu',
    subheadline: 'Berlandaskan Pancasila, UUD 1945, dan asas kekeluargaan untuk meningkatkan kesejahteraan purna PMI, keluarga, dan masyarakat desa secara berkelanjutan.',
    badgeText: 'Koperasi Konsumen Desa Berizin Akta No. 29/2023',
  },
  about: {
    badge: '( Profil Koperasi & Legalitas )',
    title: 'Koperasi Konsumen Desa Peduli Buruh Migran Indramayu',
    headline: 'Wadah Gotong Royong & Kemandirian Ekonomi Bersama',
    description: 'Koperasi Konsumen Desa Peduli Buruh Migran Indramayu hadir sebagai wadah ekonomi bersama yang didirikan berdasarkan Akta Pendirian Nomor 29 tanggal 17 Mei 2023 dan berlokasi di Desa Juntinyuat, Kecamatan Juntinyuat, Kabupaten Indramayu. Berlandaskan Pancasila, UUD 1945, dan asas kekeluargaan, koperasi ini berkomitmen untuk meningkatkan kesejahteraan anggota serta masyarakat melalui pelayanan dan pengembangan usaha koperasi yang berkelanjutan. Dengan mengedepankan prinsip keterbukaan, demokrasi, kemandirian, dan partisipasi aktif anggota, koperasi menjadi ruang kolaborasi dalam memperkuat ekonomi masyarakat serta mendukung pemberdayaan komunitas peduli buruh migran di Kabupaten Indramayu.',
    imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=900&auto=format&fit=crop&q=80',
    imageCaption: 'Legalitas Resmi Berbadan Hukum',
    legalNumber: 'Akta Pendirian Nomor 29',
    legalDate: '17 Mei 2023',
    jurisdiction: 'Desa Juntinyuat, Kab. Indramayu',
    foundationPrinciple: 'Pancasila, UUD 1945 & Asas Kekeluargaan',
    foundedYear: '2023',
    vision: 'Menjadi Koperasi yang dapat mewujudkan pelayanan yang optimal untuk peningkatan kesejahteraan Anggota Koperasi.',
    mission: 'a. Meningkatkan profesionalisme pengelola koperasi;\nb. Meningkatkan partisipasi aktif anggota;\nc. Meningkatkan pelayanan dan usaha koperasi;\nd. Melakukan kerjasama usaha strategis.',
    missions: [
      {
        id: 'mis-1',
        num: '01',
        title: 'Profesionalisme Pengelola',
        desc: 'Meningkatkan profesionalisme pengelola koperasi yang terdiri dari pengurus, pengawas, dan karyawan dalam tata kelola modern dan berintegritas.',
        tag: 'Tata Kelola Amanah',
      },
      {
        id: 'mis-2',
        num: '02',
        title: 'Partisipasi Aktif Anggota',
        desc: 'Meningkatkan partisipasi aktif seluruh anggota sebagai pemilik sekaligus pengguna utama jasa dan layanan koperasi.',
        tag: 'Demokrasi Ekonomi',
      },
      {
        id: 'mis-3',
        num: '03',
        title: 'Pelayanan & Usaha Produktif',
        desc: 'Meningkatkan pelayanan pembiayaan simpan pinjam dan pengembangan unit usaha produktif koperasi secara berkelanjutan.',
        tag: 'Kemandirian Finansial',
      },
      {
        id: 'mis-4',
        num: '04',
        title: 'Kerjasama Usaha Strategis',
        desc: 'Melakukan kerjasama usaha yang saling menguntungkan dengan mitra kerja dan pemangku kepentingan demi ekspansi ekonomi komunitas.',
        tag: 'Kolaborasi Luas',
      },
    ],
    establishedYear: 2023,
  },
  officers: [
    {
      id: 'OFF-001',
      fullName: 'Drs. H. Bambang Soedirman, M.M.',
      positionTitle: 'Ketua Pengurus',
      role: 'ketua',
      roleTag: 'Pimpinan Eksekutif Tertinggi',
      avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
      duty: 'Penanggung jawab umum arah kebijakan strategis, legalitas operasional, dan representasi resmi koperasi.',
      skNumber: 'SK-01/KOP-PMI/V/2023',
      termStartYear: 2023,
      termEndYear: 2028,
      badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      displayOrder: 1,
    },
    {
      id: 'OFF-004',
      fullName: 'Prof. Ir. Suyanto, Ph.D.',
      positionTitle: 'Ketua Badan Pengawas',
      role: 'pengawas',
      roleTag: 'Pengawas Independen',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face',
      duty: 'Pengawasan independen kepatuhan anggaran dasar, transparansi tata kelola keuangan, dan persiapan audit RAT.',
      skNumber: 'SK-04/KOP-PMI/V/2023',
      termStartYear: 2023,
      termEndYear: 2028,
      badgeColor: 'bg-purple-50 text-purple-800 border-purple-300',
      displayOrder: 2,
    },
    {
      id: 'OFF-003',
      fullName: 'Ahmad Fauzi, S.Kom.',
      positionTitle: 'Sekretaris Umum',
      role: 'sekretaris',
      roleTag: 'Administrasi & Keanggotaan',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
      duty: 'Pengelolaan tata usaha organisasi, verifikasi dokumen fisik pendaftaran anggota, dan inventaris aset kantor.',
      skNumber: 'SK-03/KOP-PMI/V/2023',
      termStartYear: 2023,
      termEndYear: 2028,
      badgeColor: 'bg-blue-50 text-blue-800 border-blue-300',
      displayOrder: 3,
    },
    {
      id: 'OFF-002',
      fullName: 'Hj. Nurul Hidayati, S.E.',
      positionTitle: 'Bendahara Kas & Perbankan',
      role: 'bendahara',
      roleTag: 'Pengelola Arus Kas & Bank',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face',
      duty: 'Pengelolaan buku kas dan bank, pencatatan simpanan pokok/wajib anggota, dan verifikasi pencairan pinjaman.',
      skNumber: 'SK-02/KOP-PMI/V/2023',
      termStartYear: 2023,
      termEndYear: 2028,
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-300',
      displayOrder: 4,
    },
  ],
  services: [
    {
      id: 'srv-1',
      code: '01',
      tag: 'Pembiayaan Adil',
      title: 'Simpan Pinjam Anggota',
      desc: 'Membantu permodalan usaha, biaya pendidikan, dan kebutuhan keluarga anggota tanpa bunga bergulung dan tanpa denda keterlambatan.',
      points: [
        'Plafon pinjaman mikro adil hingga Rp1.000.000',
        'Jasa koperasi 2% flat per bulan (tanpa denda harian)',
        'Akses terbuka setelah simpanan pokok minimal Rp500.000',
      ],
      footerNote: 'Tersedia bagi Anggota Aktif Koperasi',
    },
    {
      id: 'srv-2',
      code: '02',
      tag: 'Ekonomi Bersama',
      title: 'Unit Usaha & Niaga Desa',
      desc: 'Pengembangan usaha bersama anggota, penyediaan sembako berkualitas, dan etalase komoditas lokal untuk memutar roda ekonomi di kampung halaman.',
      points: [
        'Penyediaan kebutuhan sembako dengan harga bersahabat',
        'Fasilitasi etalase pemasaran produk UMKM purna migran',
        'Sistem kemitraan konsinyasi dan perputaran hasil usaha',
      ],
      footerNote: 'Mendorong Perputaran Ekonomi Lokal',
    },
    {
      id: 'srv-3',
      code: '03',
      tag: 'Kapasitas Anggota',
      title: 'Pemberdayaan Purna PMI',
      desc: 'Pelatihan kewirausahaan, pembinaan pembukuan keuangan mikro, serta bimbingan usaha agar purna buruh migran berdaya dan mandiri di tanah air.',
      points: [
        'Pelatihan pengelolaan arus kas usaha mikro dan keluarga',
        'Pendampingan diversifikasi usaha produktif mandiri',
        'Jejaring pendampingan dan mentoring sesama purna PMI',
      ],
      footerNote: 'Mandiri Finansial di Kampung Halaman',
    },
    {
      id: 'srv-4',
      code: '04',
      tag: 'Advokasi & Edukasi',
      title: 'Informasi & Perlindungan Migran',
      desc: 'Penyuluhan migrasi aman (safe migration), pemahaman hak ketenagakerjaan, serta layanan rujukan advokasi perlindungan buruh migran dan keluarganya.',
      points: [
        'Edukasi prosedur migrasi resmi dan perlindungan hukum',
        'Konsultasi pemenuhan hak ketenagakerjaan di luar negeri',
        'Rujukan pendampingan kasus bersama jejaring Migrant CARE',
      ],
      footerNote: 'Sinergi Komunitas Perlindungan Migran',
    },
    {
      id: 'srv-5',
      code: '05',
      tag: 'Sinergi Wilayah',
      title: 'Penguatan Ekonomi Desa',
      desc: 'Kolaborasi erat bersama Pemerintah Desa Juntinyuat, kelompok tani, nelayan, dan komunitas desa untuk memperkuat ketahanan ekonomi wilayah.',
      points: [
        'Integrasi program ketahanan pangan dan ekonomi desa',
        'Sirkulasi modal tetap berputar di dalam wilayah Juntinyuat',
        'Kemitraan strategis dengan BUMDes dan kelompok usaha lokal',
      ],
      footerNote: 'Gotong Royong Membangun Desa',
    },
    {
      id: 'srv-6',
      code: '06',
      tag: 'Transparansi Digital',
      title: 'Tata Kelola Akuntabel & SHU',
      desc: 'Pencatatan pembukuan digital transparan, pelaporan berkala, dan pembagian Sisa Hasil Usaha (SHU) secara proporsional dan adil kepada seluruh anggota.',
      points: [
        'Pencatatan mutasi kas dan simpanan berbasis sistem digital',
        'Pengawasan independen kepatuhan anggaran oleh Dewan Pengawas',
        'Pembagian SHU tahunan adil pada Rapat Anggota Tahunan (RAT)',
      ],
      footerNote: 'Audit Berkala & Akuntabilitas RAT',
    },
  ],
  contact: {
    address: 'Perumahan Wijaya kusuma, Jalan Melati II Blok C1 Nomor 44, Karangampel - Indramayu',
    phone: '+62 813-2385-0043',
    email: 'Indramayu@migrantcare.net',
    operatingHours: 'Senin – Jumat: 08:30 – 16:00 WIB | Sabtu: 08:30 – 12:00 WIB',
    whatsapp: '+62 813-2385-0043',
    googleMapsUrl: 'https://maps.google.com/?q=Karangampel+Indramayu',
    hours: 'Senin – Jumat: 08:30 – 16:00 WIB | Sabtu: 08:30 – 12:00 WIB',
  },
  faqs: [
    {
      id: 'faq-1',
      question: 'Siapa saja yang dapat bergabung menjadi anggota koperasi?',
      answer: 'Keanggotaan terbuka bagi: (1) Pekerja migran (PMI) dan keluarganya, (2) Purna pekerja migran, serta (3) Masyarakat desa yang peduli pada perlindungan buruh migran di Kabupaten Indramayu.',
    },
    {
      id: 'faq-2',
      question: 'Berapa besaran Simpanan Pokok dan apakah ada kemudahan pembayaran minimal?',
      answer: 'Simpanan Pokok adalah Rp1.000.000 yang dibayarkan satu kali. Untuk kemudahan anggota, dapat menyetorkan pembayaran minimal Rp500.000 terlebih dahulu untuk langsung diverifikasi oleh Bendahara dan membuka akses hak fasilitas pinjaman simpan pinjam.',
    },
    {
      id: 'faq-3',
      question: 'Apa saja layanan dan unit usaha yang disediakan koperasi?',
      answer: 'Layanan koperasi meliputi: (1) Simpan Pinjam, (2) Unit Usaha (toko koperasi, produk lokal), (3) Pemberdayaan Purna PMI (pelatihan keterampilan, pendampingan usaha, akses pasar), (4) Informasi & Perlindungan (edukasi migrasi aman), serta (5) Penguatan Ekonomi Desa.',
    },
    {
      id: 'faq-4',
      question: 'Bagaimana cara menghubungi sekretariat Koperasi Peduli Buruh Migran Indramayu?',
      answer: 'Anda dapat menghubungi kontak resmi WhatsApp/Telepon di +62 813-2385-0043, email di Indramayu@migrantcare.net, atau berkunjung langsung ke kantor di Perumahan Wijaya kusuma, Jalan Melati II Blok C1 Nomor 44, Karangampel - Indramayu.',
    },
  ],
  gallery: [
    {
      id: 'gal-1',
      title: 'Rapat Anggota Tahunan (RAT) Tahun Buku 2023-2024',
      category: 'ORGANISASI',
      date: '15 Februari 2024',
      location: 'Aula Kantor Koperasi Desa Juntinyuat',
      imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80',
      description: 'Musyawarah akbar pertanggungjawaban pengurus, pengesahan laporan keuangan, dan pembagian Sisa Hasil Usaha (SHU) secara transparan kepada seluruh anggota.',
      isFeatured: true,
    },
    {
      id: 'gal-2',
      title: 'Pelatihan Kewirausahaan & Literasi Finansial Purna PMI',
      category: 'PELATIHAN',
      date: '20 Mei 2024',
      location: 'Balai Pertemuan Warga Juntinyuat',
      imageUrl: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900&auto=format&fit=crop&q=80',
      description: 'Pembekalan keterampilan wirausaha mandiri, pembukuan kas digital usaha mikro, serta penyusunan rencana bisnis bagi keluarga dan purna buruh migran.',
      isFeatured: true,
    },
    {
      id: 'gal-3',
      title: 'Operasi Pasar Murah & Distribusi Sembako Anggota',
      category: 'UNIT_USAHA',
      date: '10 Agustus 2024',
      location: 'Toko Niaga Koperasi Indramayu',
      imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=900&auto=format&fit=crop&q=80',
      description: 'Penyediaan pasokan sembako terjangkau dan penyerapan produk lokal hasil kerajinan dan olahan pangan purna migran melalui etalase toko koperasi.',
      isFeatured: false,
    },
    {
      id: 'gal-4',
      title: 'Penyuluhan Migrasi Aman & Perlindungan Ketenagakerjaan',
      category: 'ADVOKASI',
      date: '12 Oktober 2024',
      location: 'Kecamatan Juntinyuat, Indramayu',
      imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=900&auto=format&fit=crop&q=80',
      description: 'Edukasi prosedur migrasi resmi, pencegahan jeratan calo ilegal/rentenir, serta penguatan posko aduan hak perlindungan buruh migran bersama Migrant CARE.',
      isFeatured: true,
    },
    {
      id: 'gal-5',
      title: 'Rapat Koordinasi & Evaluasi Kepatuhan Operasional',
      category: 'ORGANISASI',
      date: '18 Januari 2025',
      location: 'Ruang Rapat Utama Koperasi',
      imageUrl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=900&auto=format&fit=crop&q=80',
      description: 'Evaluasi kinerja triwulan buku kas, verifikasi berkas anggota fisik, serta tindak lanjut usulan pembiayaan pinjaman mikro anggota desa.',
      isFeatured: false,
    },
    {
      id: 'gal-6',
      title: 'Aksi Peduli Sosial & Santunan Keluarga Purna PMI',
      category: 'SOSIAL',
      date: '05 April 2025',
      location: 'Kompleks Karangampel & Juntinyuat',
      imageUrl: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?w=900&auto=format&fit=crop&q=80',
      description: 'Pemberian tali asih dana sosial koperasi dan paket bantuan bagi keluarga lansia purna migran yang membutuhkan sebagai wujud asas kekeluargaan.',
      isFeatured: false,
    },
    {
      id: 'gal-7',
      title: 'Pemberian Apresiasi & SHU Anggota Berprestasi',
      category: 'ORGANISASI',
      date: '12 Juni 2025',
      location: 'Aula Kantor Koperasi Desa Juntinyuat',
      imageUrl: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=900&auto=format&fit=crop&q=80',
      description: 'Penyerahan insentif partisipasi simpanan dan piagam penghargaan bagi anggota paling aktif bertransaksi di unit usaha koperasi.',
      isFeatured: false,
    },
    {
      id: 'gal-8',
      title: 'Kunjungan Lapangan & Verifikasi Usaha Anggota',
      category: 'PELATIHAN',
      date: '28 Agustus 2025',
      location: 'Sentra Usaha Olahan Pangan Juntinyuat',
      imageUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=900&auto=format&fit=crop&q=80',
      description: 'Peninjauan langsung usaha kuliner dan kerajinan tangan binaan koperasi untuk monitoring perputaran dana pembiayaan simpan pinjam.',
      isFeatured: false,
    },
  ],
}

const INITIAL_INSTALLMENT_PAYMENTS: InstallmentPayment[] = [
  {
    id: 'PAY-QRIS-001',
    paymentNumber: 'BYR-2026-001',
    loanId: 'LOAN-001',
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    amount: 1_000_000,
    method: 'QRIS',
    proofImage: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&fit=crop',
    status: 'TERVERIFIKASI',
    submittedAt: '2026-03-05 14:20:00',
    verifiedAt: '2026-03-05 15:10:00',
    verifiedBy: 'Hj. Nurul Hidayati, S.E.',
    notes: 'Angsuran Bulan ke-2 via QRIS Bank Mandiri',
  },
  {
    id: 'PAY-QRIS-002',
    paymentNumber: 'BYR-2026-002',
    loanId: 'LOAN-001',
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    amount: 1_000_000,
    method: 'QRIS',
    proofImage: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&fit=crop',
    status: 'PENDING_VERIFIKASI',
    submittedAt: '2026-04-04 10:15:00',
    notes: 'Angsuran Bulan ke-3 via QRIS BCA, mohon verifikasi',
  },
]

const INITIAL_SAVINGS: SavingsTransaction[] = [
  // Simpanan Pokok Rp1.000.000
  {
    id: 'SAV-001',
    referenceNumber: 'SP-2024-001',
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    type: 'POKOK',
    amount: 1_000_000,
    transactionDate: '2024-01-18',
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: 'Setoran Simpanan Pokok saat verifikasi fisik keanggotaan',
  },
  {
    id: 'SAV-002',
    referenceNumber: 'SP-2024-002',
    memberId: 'MEM-002',
    memberName: 'Siti Rahmawati',
    type: 'POKOK',
    amount: 1_000_000,
    transactionDate: '2024-02-12',
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: 'Setoran Simpanan Pokok saat verifikasi fisik keanggotaan',
  },
  {
    id: 'SAV-003',
    referenceNumber: 'SP-2024-003',
    memberId: 'MEM-003',
    memberName: 'Hendra Setiawan',
    type: 'POKOK',
    amount: 1_000_000,
    transactionDate: '2024-03-03',
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: 'Setoran Simpanan Pokok saat verifikasi fisik keanggotaan',
  },
  // Simpanan Wajib Rp5.000 per bulan untuk Budi Santoso
  ...Array.from({ length: 12 }, (_, i) => ({
    id: `SAV-SW-BUDI-${i + 1}`,
    referenceNumber: `SW-2025-${String(i + 1).padStart(3, '0')}`,
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    type: 'WAJIB' as const,
    amount: 5_000,
    transactionDate: `2025-${String(i + 1).padStart(2, '0')}-05`,
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: `Simpanan Wajib Bulan ke-${i + 1}`,
  })),
  // Simpanan Wajib 2026
  {
    id: 'SAV-SW-BUDI-2026-1',
    referenceNumber: 'SW-2026-001',
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    type: 'WAJIB',
    amount: 5_000,
    transactionDate: '2026-01-05',
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: 'Simpanan Wajib Januari 2026',
  },
  {
    id: 'SAV-SW-BUDI-2026-2',
    referenceNumber: 'SW-2026-002',
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    type: 'WAJIB',
    amount: 5_000,
    transactionDate: '2026-02-05',
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: 'Simpanan Wajib Februari 2026',
  },
  // Simpanan Wajib Siti Rahmawati
  ...Array.from({ length: 10 }, (_, i) => ({
    id: `SAV-SW-SITI-${i + 1}`,
    referenceNumber: `SW-2025-${String(i + 20).padStart(3, '0')}`,
    memberId: 'MEM-002',
    memberName: 'Siti Rahmawati',
    type: 'WAJIB' as const,
    amount: 5_000,
    transactionDate: `2025-${String(i + 1).padStart(2, '0')}-10`,
    recordedBy: 'Hj. Nurul Hidayati, S.E. (Bendahara)',
    notes: `Simpanan Wajib Bulan ke-${i + 1}`,
  })),
]

const INITIAL_LOANS: Loan[] = [
  // Pinjaman Aktif Budi Santoso (Rp6.000.000, Tenor 6 bulan, 2 Periode 3 bulanan)
  {
    id: 'LOAN-001',
    loanNumber: 'PJM-2026-001',
    memberId: 'MEM-001',
    memberName: 'Budi Santoso',
    memberNumber: 'AGT-2024-001',
    principalAmount: 6_000_000,
    tenorMonths: 6,
    purpose: 'Ekspansi Gerobak dan Alat Masak Usaha Kuliner',
    status: 'ACTIVE',
    monthlyInstallment: 1_000_000,
    totalRepayment: 6_060_000, // Rp6.000.000 + (2 x Rp30.000)
    totalAdminFees: 60_000,
    remainingBalance: 3_000_000, // Sudah bayar 3 bulan
    paidBalance: 3_000_000,
    applicationDate: '2026-01-10',
    reviewedAt: '2026-01-12',
    reviewedBy: 'Ahmad Fauzi, S.Kom.',
    approvedAt: '2026-01-13',
    approvedBy: 'Drs. H. Bambang Soedirman, M.M.',
    disbursedAt: '2026-01-15',
    disbursedBy: 'Hj. Nurul Hidayati, S.E.',
    periods: [
      {
        id: 'PER-001-1',
        periodNumber: 1,
        startDate: '2026-01-15',
        endDate: '2026-04-15',
        adminFee: 30_000,
        adminFeePaid: true,
        adminFeePaidAt: '2026-01-15',
        status: 'COMPLETED',
        notes: 'Periode 1 (Bulan 1-3). Biaya Admin Rp30.000 lunas saat pencairan.',
      },
      {
        id: 'PER-001-2',
        periodNumber: 2,
        startDate: '2026-04-15',
        endDate: '2026-07-15',
        adminFee: 30_000,
        adminFeePaid: true,
        adminFeePaidAt: '2026-04-15',
        status: 'ACTIVE',
        notes: 'Periode 2 (Bulan 4-6). Biaya Admin Rp30.000 lunas.',
      },
    ],
    installments: [
      {
        id: 'INS-001-1',
        monthNumber: 1,
        periodNumber: 1,
        dueDate: '2026-02-15',
        amount: 1_000_000,
        paidAmount: 1_000_000,
        paidAt: '2026-02-14',
        status: 'PAID',
      },
      {
        id: 'INS-001-2',
        monthNumber: 2,
        periodNumber: 1,
        dueDate: '2026-03-15',
        amount: 1_000_000,
        paidAmount: 1_000_000,
        paidAt: '2026-03-13',
        status: 'PAID',
      },
      {
        id: 'INS-001-3',
        monthNumber: 3,
        periodNumber: 1,
        dueDate: '2026-04-15',
        amount: 1_000_000,
        paidAmount: 1_000_000,
        paidAt: '2026-04-14',
        status: 'PAID',
      },
      {
        id: 'INS-001-4',
        monthNumber: 4,
        periodNumber: 2,
        dueDate: '2026-05-15',
        amount: 1_000_000,
        paidAmount: 0,
        status: 'UPCOMING',
      },
      {
        id: 'INS-001-5',
        monthNumber: 5,
        periodNumber: 2,
        dueDate: '2026-06-15',
        amount: 1_000_000,
        paidAmount: 0,
        status: 'UPCOMING',
      },
      {
        id: 'INS-001-6',
        monthNumber: 6,
        periodNumber: 2,
        dueDate: '2026-07-15',
        amount: 1_000_000,
        paidAmount: 0,
        status: 'UPCOMING',
      },
    ],
  },
  // Pinjaman Hendra Setiawan yang mengalami PERPANJANGAN PERIODE (EXTENDED)
  // Menunjukkan bukti aturan PRD: TIDAK ADA DENDA, melainkan biaya admin periode baru Rp30.000
  {
    id: 'LOAN-002',
    loanNumber: 'PJM-2025-018',
    memberId: 'MEM-003',
    memberName: 'Hendra Setiawan',
    memberNumber: 'AGT-2024-003',
    principalAmount: 3_000_000,
    tenorMonths: 3,
    purpose: 'Penambahan Stok Barang Sembako Lebaran',
    status: 'EXTENDED',
    monthlyInstallment: 1_000_000,
    totalRepayment: 3_060_000, // Rp3.000.000 + (2 x Rp30.000) karena perpanjangan
    totalAdminFees: 60_000,
    remainingBalance: 1_000_000, // Masih sisa Rp1.000.000 saat periode 1 berakhir
    paidBalance: 2_000_000,
    applicationDate: '2025-10-01',
    reviewedAt: '2025-10-03',
    reviewedBy: 'Ahmad Fauzi, S.Kom.',
    approvedAt: '2025-10-04',
    approvedBy: 'Drs. H. Bambang Soedirman, M.M.',
    disbursedAt: '2025-10-05',
    disbursedBy: 'Hj. Nurul Hidayati, S.E.',
    periods: [
      {
        id: 'PER-002-1',
        periodNumber: 1,
        startDate: '2025-10-05',
        endDate: '2026-01-05',
        adminFee: 30_000,
        adminFeePaid: true,
        adminFeePaidAt: '2025-10-05',
        status: 'EXTENDED',
        notes: 'Periode 1 selesai namun masih terdapat sisa pokok Rp1.000.000.',
      },
      {
        id: 'PER-002-2',
        periodNumber: 2,
        startDate: '2026-01-05',
        endDate: '2026-04-05',
        adminFee: 30_000,
        adminFeePaid: true,
        adminFeePaidAt: '2026-01-06',
        status: 'ACTIVE',
        notes: 'Perpanjangan Periode 2 (3 bulan). Dikenakan Biaya Administrasi Rp30.000 (NIHIL DENDA).',
      },
    ],
    installments: [
      {
        id: 'INS-002-1',
        monthNumber: 1,
        periodNumber: 1,
        dueDate: '2025-11-05',
        amount: 1_000_000,
        paidAmount: 1_000_000,
        paidAt: '2025-11-04',
        status: 'PAID',
      },
      {
        id: 'INS-002-2',
        monthNumber: 2,
        periodNumber: 1,
        dueDate: '2025-12-05',
        amount: 1_000_000,
        paidAmount: 1_000_000,
        paidAt: '2025-12-04',
        status: 'PAID',
      },
      {
        id: 'INS-002-3',
        monthNumber: 3,
        periodNumber: 1,
        dueDate: '2026-01-05',
        amount: 1_000_000,
        paidAmount: 0,
        status: 'DUE',
      },
      {
        id: 'INS-002-4',
        monthNumber: 4,
        periodNumber: 2,
        dueDate: '2026-02-05',
        amount: 1_000_000,
        paidAmount: 0,
        status: 'UPCOMING',
      },
    ],
  },
  // Pinjaman yang baru diajukan (SUBMITTED) oleh Siti Rahmawati
  {
    id: 'LOAN-003',
    loanNumber: 'PJM-2026-003',
    memberId: 'MEM-002',
    memberName: 'Siti Rahmawati',
    memberNumber: 'AGT-2024-002',
    principalAmount: 10_000_000,
    tenorMonths: 6,
    purpose: 'Renovasi Tempat Usaha Jahit & Konveksi',
    status: 'SUBMITTED',
    monthlyInstallment: 1_666_667,
    totalRepayment: 10_060_000,
    totalAdminFees: 60_000,
    remainingBalance: 10_000_000,
    paidBalance: 0,
    applicationDate: '2026-09-26',
    periods: generateLoanPeriods('2026-10-01', 6),
    installments: generateInstallments('2026-10-01', 10_000_000, 6),
  },
]

const INITIAL_CASH: CashTransaction[] = [
  {
    id: 'CASH-001',
    referenceNumber: 'CSH-IN-001',
    type: 'INCOME',
    category: 'SIMPANAN_POKOK',
    amount: 1_000_000,
    date: '2024-01-18',
    description: 'Setoran Simpanan Pokok Anggota AGT-2024-001 (Budi Santoso)',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-002',
    referenceNumber: 'CSH-IN-002',
    type: 'INCOME',
    category: 'SIMPANAN_POKOK',
    amount: 1_000_000,
    date: '2024-02-12',
    description: 'Setoran Simpanan Pokok Anggota AGT-2024-002 (Siti Rahmawati)',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-003',
    referenceNumber: 'CSH-IN-003',
    type: 'INCOME',
    category: 'SIMPANAN_POKOK',
    amount: 1_000_000,
    date: '2024-03-03',
    description: 'Setoran Simpanan Pokok Anggota AGT-2024-003 (Hendra Setiawan)',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-004',
    referenceNumber: 'CSH-IN-004',
    type: 'INCOME',
    category: 'BIAYA_ADMIN_PINJAMAN',
    amount: 30_000,
    date: '2026-01-15',
    description: 'Biaya Administrasi Periode 1 Pinjaman PJM-2026-001 (Budi Santoso)',
    relatedId: 'LOAN-001',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-005',
    referenceNumber: 'CSH-OUT-001',
    type: 'EXPENSE',
    category: 'PENCAIRAN_PINJAMAN',
    amount: 6_000_000,
    date: '2026-01-15',
    description: 'Pencairan Dana Pinjaman PJM-2026-001 kepada Budi Santoso',
    relatedId: 'LOAN-001',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-006',
    referenceNumber: 'CSH-IN-005',
    type: 'INCOME',
    category: 'PEMBAYARAN_CICILAN',
    amount: 3_000_000,
    date: '2026-04-14',
    description: 'Total Angsuran Bulan 1-3 Pinjaman PJM-2026-001 (Budi Santoso)',
    relatedId: 'LOAN-001',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-007',
    referenceNumber: 'CSH-IN-006',
    type: 'INCOME',
    category: 'BIAYA_ADMIN_PINJAMAN',
    amount: 30_000,
    date: '2026-01-06',
    description: 'Biaya Administrasi Perpanjangan Periode 2 Pinjaman PJM-2025-018 (Hendra Setiawan) - Nihil Denda',
    relatedId: 'LOAN-002',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
  {
    id: 'CASH-008',
    referenceNumber: 'CSH-IN-007',
    type: 'INCOME',
    category: 'SIMPANAN_WAJIB',
    amount: 110_000,
    date: '2026-02-10',
    description: 'Akumulasi Setoran Simpanan Wajib Bulanan Anggota Koperasi',
    recordedBy: 'Hj. Nurul Hidayati, S.E.',
  },
]

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'AUD-001',
    timestamp: '2026-09-27 10:15:20',
    userName: 'Ahmad Fauzi, S.Kom.',
    userRole: 'sekretaris',
    action: 'VERIFY',
    module: 'ANGGOTA',
    entityId: 'MEM-005',
    description: 'Memverifikasi berkas fisik calon anggota Rina Kartika. Status diubah ke PAYMENT_PENDING.',
  },
  {
    id: 'AUD-002',
    timestamp: '2026-09-26 14:30:11',
    userName: 'Siti Rahmawati',
    userRole: 'anggota',
    action: 'CREATE',
    module: 'PINJAMAN',
    entityId: 'LOAN-003',
    description: 'Mengajukan pinjaman baru Rp10.000.000 tenor 6 bulan untuk renovasi usaha.',
  },
  {
    id: 'AUD-003',
    timestamp: '2026-01-15 11:20:45',
    userName: 'Hj. Nurul Hidayati, S.E.',
    userRole: 'bendahara',
    action: 'DISBURSE',
    module: 'PINJAMAN',
    entityId: 'LOAN-001',
    description: 'Mencairkan dana pinjaman PJM-2026-001 sebesar Rp6.000.000 dan membukukan admin fee Rp30.000.',
  },
  {
    id: 'AUD-004',
    timestamp: '2026-01-06 09:40:02',
    userName: 'Hj. Nurul Hidayati, S.E.',
    userRole: 'bendahara',
    action: 'EXTEND',
    module: 'PINJAMAN',
    entityId: 'LOAN-002',
    description: 'Memperpanjang periode pinjaman PJM-2025-018 ke Periode 2 (3 bulan). Biaya admin Rp30.000 dibukukan tanpa denda/penalti.',
  },
]

const INITIAL_OFFICERS: Officer[] = [
  {
    id: 'OFF-001',
    userId: 'USR-KETUA-01',
    fullName: 'Drs. H. Bambang Soedirman, M.M.',
    username: 'bambang.ketua',
    email: 'ketua@koperasi-berkah.id',
    phone: '081234567890',
    role: 'ketua',
    positionTitle: 'Ketua Pengurus',
    skNumber: 'SK-01/KOP-PMI/V/2023',
    termStartYear: 2023,
    termEndYear: 2028,
    status: 'ACTIVE',
    initialPassword: 'PasswordAwal123!',
    mustChangePassword: false,
    appointedBy: 'Rapat Anggota Tahunan (RAT 2023)',
    appointedAt: '2023-05-17',
    notes: 'Penanggung jawab umum operasional & legalitas koperasi',
  },
  {
    id: 'OFF-002',
    userId: 'USR-BEND-01',
    fullName: 'Hj. Nurul Hidayati, S.E.',
    username: 'nurul.bendahara',
    email: 'bendahara@koperasi-berkah.id',
    phone: '081398765432',
    role: 'bendahara',
    positionTitle: 'Bendahara Kas & Perbankan',
    skNumber: 'SK-02/KOP-PMI/V/2023',
    termStartYear: 2023,
    termEndYear: 2028,
    status: 'ACTIVE',
    initialPassword: 'BendaharaKop2023#',
    mustChangePassword: false,
    appointedBy: 'Drs. H. Bambang Soedirman, M.M.',
    appointedAt: '2023-05-17',
    notes: 'Pengelola arus kas, perbankan, setoran simpanan, dan verifikasi pencairan pinjaman',
  },
  {
    id: 'OFF-003',
    userId: 'USR-SEKR-01',
    fullName: 'Ahmad Fauzi, S.Kom.',
    username: 'fauzi.sekretaris',
    email: 'sekretaris@koperasi-berkah.id',
    phone: '081512344321',
    role: 'sekretaris',
    positionTitle: 'Sekretaris Umum',
    skNumber: 'SK-03/KOP-PMI/V/2023',
    termStartYear: 2023,
    termEndYear: 2028,
    status: 'ACTIVE',
    initialPassword: 'SekretarisFauzi@23',
    mustChangePassword: false,
    appointedBy: 'Drs. H. Bambang Soedirman, M.M.',
    appointedAt: '2023-05-17',
    notes: 'Pengelola keanggotaan fisik, berkas KTP, risalah RAT, dan administrasi perkantoran',
  },
  {
    id: 'OFF-004',
    userId: 'USR-WAS-01',
    fullName: 'Prof. Ir. Suyanto, Ph.D.',
    username: 'suyanto.pengawas',
    email: 'pengawas@koperasi-berkah.id',
    phone: '081122334455',
    role: 'pengawas',
    positionTitle: 'Ketua Badan Pengawas',
    skNumber: 'SK-04/KOP-PMI/V/2023',
    termStartYear: 2023,
    termEndYear: 2028,
    status: 'ACTIVE',
    initialPassword: 'PengawasAmanah!23',
    mustChangePassword: false,
    appointedBy: 'Rapat Anggota Tahunan (RAT 2023)',
    appointedAt: '2023-05-17',
    notes: 'Pengawas independen tata kelola dan kepatuhan anggaran dasar',
  },
]

// --- CONTEXT INTERFACE ---
interface AppContextType {
  currentUser: User
  switchRole: (role: UserRole) => Promise<void> | void
  members: Member[]
  savings: SavingsTransaction[]
  loans: Loan[]
  cashTransactions: CashTransaction[]
  auditLogs: AuditLog[]
  registerNewMember: (
    memberData: Omit<Member, 'id' | 'memberNumber' | 'status' | 'registrationDate' | 'simpananPokokPaid'> & {
      username?: string
      password?: string
    }
  ) => Promise<{ success: boolean; message: string; memberNumber?: string }>
  verifyMemberPhysical: (memberId: string) => Promise<void> | void
  paySimpananPokok: (memberId: string) => Promise<void> | void
  paySimpananPokokPartial: (memberId: string, source?: 'KAS_TUNAI' | 'BANK') => Promise<void> | void
  paySimpananPokokFull: (memberId: string, source?: 'KAS_TUNAI' | 'BANK') => Promise<void> | void
  depositSimpananWajib: (memberId: string, amount: number) => Promise<void> | void
  submitSavingsDeposit: (data: {
    memberId?: string
    type: 'POKOK' | 'WAJIB' | 'SUKARELA'
    amount: number
    paymentMethod: 'TRANSFER_BANK' | 'QRIS' | 'TUNAI'
    proofImage?: string
    notes?: string
  }) => Promise<{ success: boolean; message: string }>
  verifySavingsDeposit: (
    savingsId: string,
    isApproved: boolean,
    rejectionReason?: string
  ) => Promise<void>
  recordOperationalExpense: (data: {
    category: CashTransactionCategory
    amount: number
    source: 'KAS_TUNAI' | 'BANK'
    recipientOrVendor: string
    description: string
    date?: string
  }) => Promise<void> | void
  submitLoanApplication: (loanData: { principalAmount: number; tenorMonths: number; purpose: string }) => Promise<void> | void
  reviewLoan: (loanId: string) => Promise<void> | void
  approveLoan: (loanId: string) => Promise<void> | void
  verifyLoanByBendahara: (loanId: string, notes?: string) => Promise<void> | void
  approveLoanByKetua: (loanId: string, notes?: string) => Promise<void> | void
  disburseLoan: (loanId: string) => Promise<void> | void
  disburseLoanWithSource: (loanId: string, source: 'KAS_TUNAI' | 'BANK') => Promise<void> | void
  payInstallment: (loanId: string, installmentId: string) => Promise<void> | void
  extendLoan: (loanId: string) => Promise<void> | void
  addCashTransaction: (data: Omit<CashTransaction, 'id' | 'referenceNumber' | 'recordedBy'>) => Promise<void> | void
  // Installment payments (QRIS & Transfer)
  installmentPayments: InstallmentPayment[]
  submitInstallmentPayment: (data: {
    loanId: string
    amount: number
    method: PaymentMethod
    proofImage?: string
    notes?: string
  }) => Promise<void> | void
  verifyInstallmentPayment: (paymentId: string, isApproved: boolean, rejectionReason?: string) => Promise<void> | void
  // Inventory
  inventoryItems: InventoryItem[]
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => Promise<void> | void
  updateInventoryItem: (id: string, item: Partial<InventoryItem>) => Promise<void> | void
  deleteInventoryItem: (id: string) => Promise<void> | void
  // CMS
  cmsContent: CmsContent
  updateCmsContent: (content: Partial<CmsContent>, skipLoading?: boolean) => Promise<void> | void
  // Manajemen Pengurus (Khusus Ketua / Superadmin)
  officers: Officer[]
  addOfficer: (data: Omit<Officer, 'id' | 'appointedAt'>) => Promise<void> | void
  updateOfficer: (id: string, data: Partial<Officer>) => Promise<void> | void
  resetOfficerPassword: (id: string, newInitialPassword: string) => Promise<void> | void
  toggleOfficerStatus: (id: string) => Promise<void> | void
  deleteOfficer: (id: string) => Promise<void> | void
  // Legacy / manual member input & Excel import
  addExistingMemberManual: (
    memberData: Partial<Member> & {
      simpananWajibAmount?: number
      simpananSukarelaAmount?: number
      source?: 'KAS_TUNAI' | 'BANK'
      syncCash?: boolean
    }
  ) => Promise<void> | void
  importLegacyData: (importedMembers: Partial<Member>[], initialCash?: number) => Promise<void> | void
  importLegacyMembersWithSavings: (
    items: RawMemberExcelRow[],
    options?: {
      syncToCashBalance?: boolean
      defaultCashSource?: 'KAS_TUNAI' | 'BANK'
    }
  ) => Promise<void> | void
  // Aggregated calculations
  getMemberSavingsSummary: (memberId: string) => { pokok: number; wajib: number; total: number }
  getCooperativeFinancialOverview: () => {
    totalAset: number
    totalSimpanan: number
    totalPiutang: number
    saldoKas: number
    pendapatanAdmin: number
    activeMembersCount: number
    activeLoansCount: number
  }
  isBackendConnected: boolean
  isAuthenticated: boolean
  refreshAppData: () => Promise<void>
  refreshCmsContent: () => Promise<void>
  loginWithCredentials: (login: string, pass: string) => Promise<UserRole | null>
  logoutUser: () => Promise<void>
  updateUserProfile: (data: {
    name: string
    phone?: string
    avatarUrl?: string
    email?: string
    address?: string
  }) => Promise<{ success: boolean; message: string }>
  changeUserPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; message: string }>
  showActionLoading: (title?: string, description?: string, icon?: any) => void
  hideActionLoading: () => void
  withActionLoading: <T>(fn: () => Promise<T> | T, options?: any) => Promise<T>
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void
}

const DEMO_CREDENTIALS: Record<UserRole, { login: string; pass: string }> = {
  ketua: { login: 'ketua', pass: 'password123' },
  sekretaris: { login: 'sekretaris', pass: 'password123' },
  bendahara: { login: 'bendahara', pass: 'password123' },
  pengawas: { login: 'pengawas', pass: 'password123' },
  anggota: { login: 'anggota', pass: 'password123' },
  calon_anggota: { login: 'calon_anggota', pass: 'password123' },
}

function loadStorageData<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(fallback)) {
        if (Array.isArray(parsed) && parsed.length > 0) return parsed as unknown as T
      } else if (parsed && typeof parsed === 'object') {
        return parsed as unknown as T
      }
    }
  } catch (e) {
    console.warn(`Failed reading ${key} from localStorage:`, e)
  }
  return fallback
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showActionLoading, hideActionLoading, withActionLoading, showToast } = useLoading()
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem('migrantcare_token')
  })
  const [currentRole, setCurrentRole] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem('koperasi_current_role') as UserRole
      if (saved && INITIAL_USERS[saved]) return saved
    } catch {}
    return 'anggota'
  })
  const [currentUser, setCurrentUser] = useState<User>(() => {
    try {
      const saved = localStorage.getItem('koperasi_current_user')
      if (saved) return JSON.parse(saved)
      const savedRole = localStorage.getItem('koperasi_current_role') as UserRole
      if (savedRole && INITIAL_USERS[savedRole]) return INITIAL_USERS[savedRole]
    } catch {}
    return INITIAL_USERS['anggota']
  })
  const [members, setMembers] = useState<Member[]>(() => loadStorageData('koperasi_members', INITIAL_MEMBERS))
  const [savings, setSavings] = useState<SavingsTransaction[]>(() => loadStorageData('koperasi_savings', INITIAL_SAVINGS))
  const [loans, setLoans] = useState<Loan[]>(() => loadStorageData('koperasi_loans', INITIAL_LOANS))
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>(() => loadStorageData('koperasi_cash_transactions', INITIAL_CASH))
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => loadStorageData('koperasi_audit_logs', INITIAL_AUDIT_LOGS))
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(() => loadStorageData('koperasi_inventory_items', INITIAL_INVENTORY))
  const [cmsContent, setCmsContent] = useState<CmsContent>(() => {
    try {
      const stored = localStorage.getItem('koperasi_cms_content')
      if (stored) {
        const parsed = JSON.parse(stored)
        return {
          ...INITIAL_CMS,
          ...parsed,
          hero: { ...INITIAL_CMS.hero, ...(parsed.hero || {}) },
          about: { ...INITIAL_CMS.about, ...(parsed.about || {}) },
          contact: { ...INITIAL_CMS.contact, ...(parsed.contact || {}) },
          officers: Array.isArray(parsed.officers) ? parsed.officers : INITIAL_CMS.officers,
          services: Array.isArray(parsed.services) ? parsed.services : INITIAL_CMS.services,
          gallery: Array.isArray(parsed.gallery) ? parsed.gallery : INITIAL_CMS.gallery,
          faqs: Array.isArray(parsed.faqs) ? parsed.faqs : INITIAL_CMS.faqs,
        }
      }
    } catch (e) {
      console.warn('Failed reading cmsContent from localStorage', e)
    }
    return INITIAL_CMS
  })
  const [installmentPayments, setInstallmentPayments] = useState<InstallmentPayment[]>(() => loadStorageData('koperasi_installment_payments', INITIAL_INSTALLMENT_PAYMENTS))
  const [officers, setOfficers] = useState<Officer[]>(() => loadStorageData('koperasi_officers', INITIAL_OFFICERS))
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false)

  // Auto-sync state to localStorage so modifications never disappear across reloads
  useEffect(() => {
    try { localStorage.setItem('koperasi_members', JSON.stringify(members)) } catch {}
  }, [members])
  useEffect(() => {
    try { localStorage.setItem('koperasi_savings', JSON.stringify(savings)) } catch {}
  }, [savings])
  useEffect(() => {
    try { localStorage.setItem('koperasi_loans', JSON.stringify(loans)) } catch {}
  }, [loans])
  useEffect(() => {
    try { localStorage.setItem('koperasi_cash_transactions', JSON.stringify(cashTransactions)) } catch {}
  }, [cashTransactions])
  useEffect(() => {
    try { localStorage.setItem('koperasi_inventory_items', JSON.stringify(inventoryItems)) } catch {}
  }, [inventoryItems])
  useEffect(() => {
    try { localStorage.setItem('koperasi_audit_logs', JSON.stringify(auditLogs)) } catch {}
  }, [auditLogs])
  useEffect(() => {
    try { localStorage.setItem('koperasi_installment_payments', JSON.stringify(installmentPayments)) } catch {}
  }, [installmentPayments])
  useEffect(() => {
    try { localStorage.setItem('koperasi_officers', JSON.stringify(officers)) } catch {}
  }, [officers])
  useEffect(() => {
    try {
      if (isAuthenticated) {
        localStorage.setItem('koperasi_current_role', currentRole)
        localStorage.setItem('koperasi_current_user', JSON.stringify(currentUser))
      } else {
        localStorage.removeItem('koperasi_current_role')
        localStorage.removeItem('koperasi_current_user')
      }
    } catch {}
  }, [isAuthenticated, currentRole, currentUser])

  const refreshAppData = async () => {
    try {
      const [mRes, sRes, lRes, cRes, iRes, aRes, oRes, pRes] = await Promise.allSettled([
        membersApi.getAll(),
        savingsApi.getAll(),
        loansApi.getAll(),
        cashApi.getAll(),
        inventoryApi.getAll(),
        auditLogsApi.getAll(),
        officersApi.getAll(),
        paymentsApi.getAll(),
      ])

      if (mRes.status === 'fulfilled' && mRes.value.success && mRes.value.data) {
        setMembers(mRes.value.data)
        try { localStorage.setItem('koperasi_members', JSON.stringify(mRes.value.data)) } catch {}
      }
      if (sRes.status === 'fulfilled' && sRes.value.success && sRes.value.data) {
        setSavings(sRes.value.data)
        try { localStorage.setItem('koperasi_savings', JSON.stringify(sRes.value.data)) } catch {}
      }
      if (lRes.status === 'fulfilled' && lRes.value.success && lRes.value.data) {
        setLoans(lRes.value.data)
        try { localStorage.setItem('koperasi_loans', JSON.stringify(lRes.value.data)) } catch {}
      }
      if (pRes.status === 'fulfilled' && pRes.value.success && pRes.value.data) {
        setInstallmentPayments(pRes.value.data)
        try { localStorage.setItem('koperasi_installment_payments', JSON.stringify(pRes.value.data)) } catch {}
      }
      if (cRes.status === 'fulfilled' && cRes.value.success && cRes.value.data) {
        setCashTransactions(cRes.value.data)
        try { localStorage.setItem('koperasi_cash_transactions', JSON.stringify(cRes.value.data)) } catch {}
      }
      if (iRes.status === 'fulfilled' && iRes.value.success && iRes.value.data) {
        setInventoryItems(iRes.value.data)
        try { localStorage.setItem('koperasi_inventory_items', JSON.stringify(iRes.value.data)) } catch {}
      }
      if (aRes.status === 'fulfilled' && aRes.value.success && aRes.value.data) {
        setAuditLogs(aRes.value.data)
        try { localStorage.setItem('koperasi_audit_logs', JSON.stringify(aRes.value.data)) } catch {}
      }
      if (oRes.status === 'fulfilled' && oRes.value.success && oRes.value.data) {
        const mappedOfficers = oRes.value.data.map((o: any) => ({
          id: String(o.id),
          userId: String(o.user_id),
          memberId: o.member_id ? String(o.member_id) : undefined,
          fullName: o.name,
          username: o.username,
          email: o.email,
          phone: o.phone,
          role: o.role,
          positionTitle: o.position_title,
          skNumber: o.sk_number || '',
          termStartYear: o.term_start_year,
          termEndYear: o.term_end_year,
          status: o.status,
          initialPassword: o.initial_password_hint || '',
          mustChangePassword: o.must_change_password,
          appointedBy: 'Ketua Pengurus',
          appointedAt: o.appointed_at || '',
        }))
        setOfficers(mappedOfficers)
        try { localStorage.setItem('koperasi_officers', JSON.stringify(mappedOfficers)) } catch {}
      }

      // Also refresh public CMS data
      await refreshCmsContent()
    } catch (err) {
      console.warn('Syncing data from backend:', err)
    }
  }

  // Sinkronisasi data CMS publik secara bersih dari backend
  const refreshCmsContent = async () => {
    try {
      const res = await cmsApi.getPublicContent()
      if (res && res.success && res.data) {
        setIsBackendConnected(true)
        const next: CmsContent = {
          logoUrl: res.data.logoUrl || INITIAL_CMS.logoUrl,
          siteTitle: res.data.siteTitle || INITIAL_CMS.siteTitle,
          tagline: res.data.tagline || INITIAL_CMS.tagline,
          hero: res.data.hero ? { ...INITIAL_CMS.hero, ...res.data.hero } : INITIAL_CMS.hero,
          about: res.data.about ? { ...INITIAL_CMS.about, ...res.data.about } : INITIAL_CMS.about,
          officers: Array.isArray(res.data.officers) ? res.data.officers : INITIAL_CMS.officers,
          services: Array.isArray(res.data.services)
            ? [...res.data.services].sort((a, b) => {
                const numA = parseInt(a.code || '0', 10)
                const numB = parseInt(b.code || '0', 10)
                if (!isNaN(numA) && !isNaN(numB)) return numA - numB
                return (a.code || '').localeCompare(b.code || '', undefined, { numeric: true })
              })
            : INITIAL_CMS.services,
          gallery: Array.isArray(res.data.gallery) ? res.data.gallery : INITIAL_CMS.gallery,
          contact: res.data.contact ? { ...INITIAL_CMS.contact, ...res.data.contact } : INITIAL_CMS.contact,
          faqs: Array.isArray(res.data.faqs) ? res.data.faqs : INITIAL_CMS.faqs,
        }
        setCmsContent(next)
        try {
          localStorage.setItem('koperasi_cms_content', JSON.stringify(next))
        } catch (e) {}
      }
    } catch (err) {
      console.warn('API backend CMS not reachable, using cached state:', err)
    }
  }

  // Fetch dynamic CMS data & restore / auto-authenticate on startup
  useEffect(() => {
    const initAppAuthAndSync = async () => {
      // 1. Ambil konten publik CMS
      await refreshCmsContent()

      // 2. Cek token yang sudah tersimpan
      const existingToken = localStorage.getItem('migrantcare_token')

      if (existingToken) {
        try {
          const res = await authApi.me()
          if (res.success && res.user) {
            setIsAuthenticated(true)
            setCurrentUser({
              id: String(res.user.id),
              name: res.user.name,
              email: res.user.email,
              phone: res.user.phone,
              role: res.user.role as UserRole,
              avatarUrl: res.user.avatar_url || '',
              memberId: res.user.member?.id ? String(res.user.member.id) : undefined,
            })
            setCurrentRole(res.user.role as UserRole)
            await refreshAppData()
          } else {
            clearAuthToken()
            setIsAuthenticated(false)
          }
        } catch {
          clearAuthToken()
          setIsAuthenticated(false)
        }
      } else {
        setIsAuthenticated(false)
      }
    }

    initAppAuthAndSync()
  }, [])

  const loginWithCredentials = async (login: string, pass: string): Promise<UserRole | null> => {
    return withActionLoading(
      async () => {
        try {
          const res = await authApi.login(login, pass)
          if (res.success && res.user) {
            setIsAuthenticated(true)
            const role = res.user.role as UserRole
            setCurrentUser({
              id: String(res.user.id),
              name: res.user.name,
              email: res.user.email,
              phone: res.user.phone,
              role: role,
              avatarUrl: res.user.avatar_url || '',
              memberId: res.user.member?.id ? String(res.user.member.id) : undefined,
            })
            setCurrentRole(role)
            await refreshAppData()
            return role
          }
        } catch (err: any) {
          console.warn('Backend login attempt failed:', err.message)
          throw err
        }
        return null
      },
      {
        title: 'Memverifikasi Kredensial',
        description: 'Memeriksa hak akses dan mengautentikasi sesi akun Anda...',
        icon: 'verify',
        successMessage: 'Autentikasi berhasil! Selamat datang.',
      }
    )
  }

  const logoutUser = async () => {
    return withActionLoading(
      async () => {
        try {
          await authApi.logout()
        } catch {
          // ignore
        }
        clearAuthToken()
        localStorage.removeItem('migrantcare_token')
        localStorage.removeItem('koperasi_current_role')
        localStorage.removeItem('koperasi_current_user')
        setIsAuthenticated(false)
        setCurrentRole('anggota')
        setCurrentUser(INITIAL_USERS['anggota'])
        window.history.pushState({}, '', '/')
        window.location.hash = '#/public'
        window.dispatchEvent(new Event('cleanroutechange'))
      },
      {
        title: 'Mengakhiri Sesi Akun',
        description: 'Menutup sesi dan membersihkan kredensial otentikasi aman...',
        icon: 'sync',
        successMessage: 'Anda telah berhasil keluar dari sistem.',
      }
    )
  }

  const switchRole = async (role: UserRole) => {
    setCurrentRole(role)
    const baseUser = INITIAL_USERS[role]
    setCurrentUser(baseUser)
    try {
      localStorage.setItem('koperasi_current_role', role)
      localStorage.setItem('koperasi_current_user', JSON.stringify(baseUser))
    } catch {}

    // Otomatis otentikasi Sanctum Bearer token dengan kredensial peran yang dipilih
    const creds = DEMO_CREDENTIALS[role]
    if (creds) {
      try {
        const res = await authApi.login(creds.login, creds.pass)
        if (res.success && res.user) {
          setIsAuthenticated(true)
          setCurrentUser({
            id: String(res.user.id),
            name: res.user.name,
            email: res.user.email,
            phone: res.user.phone,
            role: res.user.role as UserRole,
            avatarUrl: res.user.avatar_url || baseUser.avatarUrl,
            memberId: res.user.member?.id ? String(res.user.member.id) : baseUser.memberId,
          })
          await refreshAppData()
        }
      } catch (err) {
        console.warn(`Auto-login switchRole to ${role} failed:`, err)
      }
    }
  }

  const updateUserProfile = async (data: {
    name: string
    phone?: string
    avatarUrl?: string
    email?: string
    address?: string
  }): Promise<{ success: boolean; message: string }> => {
    return withActionLoading(
      async () => {
        if (isAuthenticated) {
          const res = await authApi.updateProfile({
            name: data.name,
            phone: data.phone,
            email: data.email,
            avatar_url: data.avatarUrl,
            address: data.address,
          })
          if (res.success && res.user) {
            setCurrentUser((prev) => ({
              ...prev,
              name: res.user.name,
              phone: res.user.phone || prev.phone,
              email: res.user.email || prev.email,
              avatarUrl: res.user.avatar_url || prev.avatarUrl,
            }))
            setMembers((prev) =>
              prev.map((m) =>
                (m.userId && String(m.userId) === String(res.user.id)) ||
                (m.email && m.email === res.user.email) ||
                (currentUser.memberId && String(m.id) === String(currentUser.memberId))
                  ? {
                      ...m,
                      fullName: res.user.name,
                      phone: res.user.phone || m.phone,
                      email: res.user.email || m.email,
                      address: data.address || m.address,
                      avatarUrl: res.user.avatar_url || m.avatarUrl,
                    }
                  : m
              )
            )
            setOfficers((prev) =>
              prev.map((o) =>
                String(o.userId) === String(res.user.id) || o.email === res.user.email
                  ? {
                      ...o,
                      fullName: res.user.name,
                      phone: res.user.phone || o.phone,
                      email: res.user.email || o.email,
                    }
                  : o
              )
            )
            logAudit('UPDATE', 'PENGATURAN', String(res.user.id), `Pembaruan profil ${res.user.name}`)
            return { success: true, message: res.message || 'Profil berhasil diperbarui.' }
          }
        }

        // Local fallback
        setCurrentUser((prev) => ({
          ...prev,
          name: data.name,
          phone: data.phone || prev.phone,
          email: data.email || prev.email,
          avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : prev.avatarUrl,
        }))
        setMembers((prev) =>
          prev.map((m) =>
            (m.userId && String(m.userId) === String(currentUser.id)) ||
            (currentUser.memberId && String(m.id) === String(currentUser.memberId))
              ? {
                  ...m,
                  fullName: data.name,
                  phone: data.phone || m.phone,
                  email: data.email || m.email,
                  address: data.address || m.address,
                  avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : m.avatarUrl,
                }
              : m
          )
        )
        logAudit('UPDATE', 'PENGATURAN', currentUser.id, `Pembaruan profil mandiri ${data.name}`)
        return { success: true, message: 'Profil akun berhasil diperbarui.' }
      },
      {
        title: 'Memperbarui Profil Pengguna',
        description: 'Menyimpan perubahan nama, kontak, alamat, dan foto profil...',
        icon: 'member',
        successMessage: 'Profil akun berhasil diperbarui!',
      }
    )
  }

  const changeUserPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> => {
    return withActionLoading(
      async () => {
        if (isAuthenticated) {
          const res = await authApi.changePassword(currentPassword, newPassword)
          logAudit('UPDATE', 'PENGATURAN', currentUser.id, `Penggantian kata sandi akun ${currentUser.name}`)
          return { success: true, message: res.message || 'Kata sandi berhasil diperbarui.' }
        }
        logAudit('UPDATE', 'PENGATURAN', currentUser.id, `Penggantian kata sandi mandiri ${currentUser.name}`)
        return { success: true, message: 'Kata sandi berhasil diperbarui.' }
      },
      {
        title: 'Mengubah Kata Sandi Akun',
        description: 'Memperbarui kata sandi akun dengan enkripsi aman...',
        icon: 'verify',
        successMessage: 'Kata sandi berhasil diperbarui dengan aman!',
      }
    )
  }

  const logAudit = (
    action: AuditLog['action'],
    module: AuditLog['module'],
    entityId: string,
    description: string
  ) => {
    const newLog: AuditLog = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      userName: currentUser.name,
      userRole: currentRole,
      action,
      module,
      entityId,
      description,
    }
    setAuditLogs((prev) => [newLog, ...prev])
  }

  // 1. Registrasi Calon Anggota Baru (Online)
  const registerNewMember = async (
    memberData: Omit<Member, 'id' | 'memberNumber' | 'status' | 'registrationDate' | 'simpananPokokPaid'> & {
      username?: string
      password?: string
    }
  ): Promise<{ success: boolean; message: string; memberNumber?: string }> => {
    return withActionLoading(
      async () => {
        let memberNum = `CALON-2026-${String(members.length + 1).padStart(3, '0')}`
        let newId = `MEM-${String(members.length + 1).padStart(3, '0')}`

        try {
          const res = await authApi.register({
            fullName: memberData.fullName,
            username: memberData.username,
            nik: memberData.nik,
            email: memberData.email,
            phone: memberData.phone,
            address: memberData.address,
            occupation: memberData.occupation,
            birthDate: memberData.birthDate,
            birthPlace: memberData.birthPlace,
            gender: memberData.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki',
            ktpImage: memberData.ktpImage,
            password: memberData.password || 'password123',
          })

          if (res?.data?.member_number) {
            memberNum = res.data.member_number
          }
          if (res?.data?.member_id) {
            newId = String(res.data.member_id)
          }

          const newMember: Member = {
            ...memberData,
            id: newId,
            memberNumber: memberNum,
            status: 'PENDING_VERIFICATION',
            registrationDate: new Date().toISOString().split('T')[0],
            simpananPokokPaid: false,
          }
          setMembers((prev) => [newMember, ...prev.filter((m) => m.nik !== memberData.nik && m.email !== memberData.email)])
          logAudit('CREATE', 'ANGGOTA', newId, `Calon anggota baru terdaftar online: ${memberData.fullName}`)

          await refreshAppData()
          return { success: true, message: res?.message || 'Pendaftaran calon anggota berhasil dikirim!', memberNumber: memberNum }
        } catch (err: any) {
          console.error('Registration failed:', err)
          throw err
        }
      },
      {
        title: 'Mendaftarkan Calon Anggota',
        description: 'Menyimpan formulir pendaftaran dan mengunggah dokumen KTP...',
        icon: 'member',
        successMessage: 'Pendaftaran calon anggota berhasil dikirim!',
      }
    )
  }

  // 2. Verifikasi Dokumen Fisik Calon Anggota (oleh Sekretaris)
  const verifyMemberPhysical = async (memberId: string) => {
    return withActionLoading(
      async () => {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  status: 'PAYMENT_PENDING',
                  verifiedAt: new Date().toISOString().split('T')[0],
                  verifiedBy: currentUser.name,
                }
              : m
          )
        )
        const m = members.find((x) => x.id === memberId)
        logAudit('VERIFY', 'ANGGOTA', memberId, `Verifikasi dokumen fisik calon anggota ${m?.fullName || memberId} berhasil. Menunggu setoran Simpanan Pokok.`)

        const backendId = memberId.startsWith('MEM-') ? memberId.replace('MEM-', '') : memberId
        try {
          await membersApi.verify(backendId)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend verify member failed:', err)
        }
      },
      {
        title: 'Verifikasi Calon Anggota',
        description: 'Sekretaris memverifikasi kelengkapan dokumen fisik calon anggota...',
        icon: 'verify',
        successMessage: 'Verifikasi berhasil disahkan! Menunggu pembayaran Simpanan Pokok.',
      }
    )
  }

  // 3.1 Pembayaran Simpanan Pokok Parsial 50% (Rp500.000) - Buka Hak Pinjaman
  const paySimpananPokokPartial = async (memberId: string, source: 'KAS_TUNAI' | 'BANK' = 'KAS_TUNAI') => {
    return withActionLoading(
      async () => {
        const receiptNum = `SP-500K-${Date.now().toString().slice(-6)}`
        const today = new Date().toISOString().split('T')[0]
        const target = members.find((m) => m.id === memberId)
        if (!target) return

        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  status: 'ACTIVE',
                  memberNumber: m.memberNumber.startsWith('CALON-') ? `AGT-2026-${m.id.replace('MEM-', '')}` : m.memberNumber,
                  simpananPokokPaid: true,
                  simpananPokokPaidAt: today,
                  simpananPokokReceiptNumber: receiptNum,
                  simpananPokokPaidAmount: 500_000,
                  simpananPokokStatus: 'PARTIAL_500K',
                  isLoanFeatureUnlocked: true,
                  activatedAt: m.activatedAt || today,
                }
              : m
          )
        )

        // Catat mutasi simpanan pokok Rp500.000
        const newSavings: SavingsTransaction = {
          id: `SAV-${Date.now()}`,
          referenceNumber: receiptNum,
          memberId,
          memberName: target.fullName,
          type: 'POKOK',
          amount: 500_000,
          transactionDate: today,
          recordedBy: currentUser.name,
          notes: `Pembayaran Setoran Minimal Simpanan Pokok (50% = Rp500.000 via ${source === 'BANK' ? 'Bank Transfer' : 'Kas Tunai'}). Akses pinjaman terbuka.`,
        }
        setSavings((prev) => [newSavings, ...prev])

        // Catat kas masuk Rp500.000
        const newCash: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: `CSH-IN-${receiptNum}`,
          type: 'INCOME',
          category: 'SIMPANAN_POKOK',
          amount: 500_000,
          date: today,
          description: `Setoran Simpanan Pokok Minimal (50%) Anggota ${target.fullName} (${source})`,
          relatedId: memberId,
          recordedBy: currentUser.name,
          source,
        }
        setCashTransactions((prev) => [newCash, ...prev])

        logAudit('UPDATE', 'ANGGOTA', memberId, `Setoran Simpanan Pokok 50% (Rp500.000 via ${source}) diterima. Akun ${target.fullName} AKTIF & Akses pinjaman TERBUKA.`)

        const backendId = memberId.startsWith('MEM-') ? memberId.replace('MEM-', '') : memberId
        try {
          await membersApi.paySimpananPokok(backendId, { amount: 500000, source })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend pay simpanan pokok partial failed:', err)
        }
      },
      {
        title: 'Pembayaran Simpanan Pokok 50%',
        description: 'Mencatat setoran minimal Rp500.000, mengaktifkan akun anggota & membuka akses pinjaman...',
        icon: 'money',
        successMessage: 'Setoran Simpanan Pokok 50% berhasil diterima. Akun anggota kini Aktif!',
      }
    )
  }

  // 3.2 Pembayaran Simpanan Pokok Penuh / Pelunasan (Rp1.000.000 atau sisa Rp500.000)
  const paySimpananPokokFull = async (memberId: string, source: 'KAS_TUNAI' | 'BANK' = 'KAS_TUNAI') => {
    return withActionLoading(
      async () => {
        const receiptNum = `SP-1M-${Date.now().toString().slice(-6)}`
        const today = new Date().toISOString().split('T')[0]
        const target = members.find((m) => m.id === memberId)
        if (!target) return

        const previousPaid = target.simpananPokokPaidAmount || 0
        const remainingToPay = Math.max(0, 1_000_000 - previousPaid)
        const amountToRecord = remainingToPay > 0 ? remainingToPay : 1_000_000

        setMembers((prev) =>
          prev.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  status: 'ACTIVE',
                  memberNumber: m.memberNumber.startsWith('CALON-') ? `AGT-2026-${m.id.replace('MEM-', '')}` : m.memberNumber,
                  simpananPokokPaid: true,
                  simpananPokokPaidAt: today,
                  simpananPokokReceiptNumber: receiptNum,
                  simpananPokokPaidAmount: 1_000_000,
                  simpananPokokStatus: 'PAID_FULL',
                  isLoanFeatureUnlocked: true,
                  activatedAt: m.activatedAt || today,
                }
              : m
          )
        )

        const newSavings: SavingsTransaction = {
          id: `SAV-${Date.now()}`,
          referenceNumber: receiptNum,
          memberId,
          memberName: target.fullName,
          type: 'POKOK',
          amount: amountToRecord,
          transactionDate: today,
          recordedBy: currentUser.name,
          notes: previousPaid > 0
            ? `Pelunasan Simpanan Pokok sisa Rp${amountToRecord.toLocaleString('id-ID')} via ${source === 'BANK' ? 'Bank' : 'Kas Tunai'}`
            : `Pembayaran Penuh Simpanan Pokok (Rp1.000.000 via ${source === 'BANK' ? 'Bank' : 'Kas Tunai'})`,
        }
        setSavings((prev) => [newSavings, ...prev])

        const newCash: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: `CSH-IN-${receiptNum}`,
          type: 'INCOME',
          category: 'SIMPANAN_POKOK',
          amount: amountToRecord,
          date: today,
          description: previousPaid > 0
            ? `Pelunasan Simpanan Pokok Anggota ${target.fullName} (${source})`
            : `Setoran Penuh Simpanan Pokok Anggota ${target.fullName} (${source})`,
          relatedId: memberId,
          recordedBy: currentUser.name,
          source,
        }
        setCashTransactions((prev) => [newCash, ...prev])

        logAudit('UPDATE', 'ANGGOTA', memberId, `Simpanan Pokok Rp${amountToRecord.toLocaleString('id-ID')} dibayar. Status SP ${target.fullName} kini LUNAS PENUH.`)

        const backendId = memberId.startsWith('MEM-') ? memberId.replace('MEM-', '') : memberId
        try {
          await membersApi.paySimpananPokok(backendId, { amount: amountToRecord, source })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend pay simpanan pokok full failed:', err)
        }
      },
      {
        title: 'Pelunasan Simpanan Pokok',
        description: 'Mencatat pembayaran lunas Simpanan Pokok dan memperbarui buku kas...',
        icon: 'money',
        successMessage: 'Simpanan Pokok Lunas Penuh berhasil dicatat!',
      }
    )
  }

  // Alias kompatibilitas
  const paySimpananPokok = (memberId: string) => {
    return paySimpananPokokFull(memberId, 'KAS_TUNAI')
  }

  // 3.3 Pencatatan Pengeluaran Operasional Non-Anggota (oleh Bendahara)
  const recordOperationalExpense = async (data: {
    category: CashTransactionCategory
    amount: number
    source: 'KAS_TUNAI' | 'BANK'
    recipientOrVendor: string
    description: string
    date?: string
  }) => {
    return withActionLoading(
      async () => {
        const today = data.date || new Date().toISOString().split('T')[0]
        const refNum = `CSH-OPR-${Date.now().toString().slice(-6)}`
        const newCash: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: refNum,
          type: 'EXPENSE',
          category: data.category,
          amount: data.amount,
          date: today,
          description: data.description,
          recordedBy: currentUser.name,
          source: data.source,
          recipientOrVendor: data.recipientOrVendor,
        }
        setCashTransactions((prev) => [newCash, ...prev])
        logAudit('CREATE', 'KAS', newCash.id, `Pengeluaran operasional Rp${data.amount.toLocaleString('id-ID')} kepada ${data.recipientOrVendor} (${data.category}) via ${data.source}.`)

        try {
          await cashApi.create({
            type: 'EXPENSE',
            category: data.category,
            amount: data.amount,
            date: today,
            description: data.description,
            source: data.source,
            recipient_or_vendor: data.recipientOrVendor,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend record expense failed:', err)
        }
      },
      {
        title: 'Mencatat Pengeluaran Operasional',
        description: 'Menyimpan bukti pengeluaran operasional ke buku kas koperasi...',
        icon: 'money',
        successMessage: 'Pengeluaran kas operasional berhasil dicatat!',
      }
    )
  }

  // 4. Setor Simpanan Wajib (Rp5.000 kelipatan)
  const depositSimpananWajib = async (memberId: string, amount: number) => {
    return withActionLoading(
      async () => {
        const target = members.find((m) => m.id === memberId)
        if (!target) return
        const today = new Date().toISOString().split('T')[0]
        const receiptNum = `SW-${Date.now().toString().slice(-6)}`

        const newSavings: SavingsTransaction = {
          id: `SAV-${Date.now()}`,
          referenceNumber: receiptNum,
          memberId,
          memberName: target.fullName,
          type: 'WAJIB',
          amount,
          transactionDate: today,
          recordedBy: currentUser.name,
          notes: `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')}`,
        }
        setSavings((prev) => [newSavings, ...prev])

        const newCash: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: `CSH-IN-${receiptNum}`,
          type: 'INCOME',
          category: 'SIMPANAN_WAJIB',
          amount,
          date: today,
          description: `Setoran Simpanan Wajib ${target.fullName}`,
          relatedId: memberId,
          recordedBy: currentUser.name,
        }
        setCashTransactions((prev) => [newCash, ...prev])

        logAudit('CREATE', 'SIMPANAN', memberId, `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')} untuk ${target.fullName}.`)

        const backendId = memberId.startsWith('MEM-') ? memberId.replace('MEM-', '') : memberId
        try {
          await savingsApi.create({
            member_id: backendId,
            type: 'WAJIB',
            amount,
            source: 'BANK',
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend deposit simpanan wajib failed:', err)
        }
      },
      {
        title: 'Mencatat Simpanan Wajib',
        description: 'Memproses setoran Simpanan Wajib dan memperbarui saldo simpanan...',
        icon: 'save',
        successMessage: `Setoran Simpanan Wajib Rp${amount.toLocaleString('id-ID')} berhasil dicatat!`,
      }
    )
  }

  // 4b. Pengajuan Setoran Simpanan Mandiri (Wajib / Sukarela / Pokok) oleh Anggota dengan Upload Bukti Transfer
  const submitSavingsDeposit = async (data: {
    memberId?: string
    type: 'POKOK' | 'WAJIB' | 'SUKARELA'
    amount: number
    paymentMethod: 'TRANSFER_BANK' | 'QRIS' | 'TUNAI'
    proofImage?: string
    notes?: string
  }): Promise<{ success: boolean; message: string }> => {
    return withActionLoading(
      async () => {
        const targetMember = members.find(
          (m) =>
            (data.memberId && m.id === data.memberId) ||
            (currentUser.id && String(m.userId) === String(currentUser.id)) ||
            (currentUser.memberId && String(m.id) === String(currentUser.memberId))
        )
        const effectiveMemberId = targetMember?.id || data.memberId || currentUser.memberId || '1'
        const memberName = targetMember?.fullName || currentUser.name
        const today = new Date().toISOString().split('T')[0]
        const refNum = `DEP-${Date.now().toString().slice(-6)}`

        // Optimistic local state update
        const newSavings: SavingsTransaction = {
          id: `SAV-${Date.now()}`,
          referenceNumber: refNum,
          memberId: effectiveMemberId,
          memberName: memberName,
          type: data.type,
          amount: data.amount,
          status: 'PENDING_VERIFIKASI',
          source: data.paymentMethod === 'TUNAI' ? 'KAS_TUNAI' : 'BANK',
          paymentMethod: data.paymentMethod,
          proofImageUrl: data.proofImage,
          transactionDate: today,
          recordedBy: currentUser.name,
          notes: data.notes || `Setoran ${data.type} mandiri via ${data.paymentMethod}`,
        }
        setSavings((prev) => [newSavings, ...prev])

        logAudit(
          'SUBMIT',
          'SIMPANAN',
          newSavings.id,
          `Pengajuan setoran ${data.type} Rp${data.amount.toLocaleString('id-ID')} via ${data.paymentMethod} oleh ${memberName}. Menunggu verifikasi Bendahara.`
        )

        try {
          const res = await savingsApi.deposit({
            type: data.type,
            amount: data.amount,
            payment_method: data.paymentMethod,
            proof_image_url: data.proofImage,
            notes: data.notes,
          })
          await refreshAppData()
          return { success: true, message: res.message || 'Setoran simpanan dan bukti transfer berhasil dikirim. Menunggu verifikasi Bendahara.' }
        } catch (err: any) {
          console.warn('Backend savings deposit sync:', err)
          return { success: true, message: 'Bukti transfer berhasil disimpan. Menunggu verifikasi Bendahara.' }
        }
      },
      {
        title: 'Mengirim Setoran Simpanan',
        description: 'Mengunggah bukti transfer dan mendaftarkan setoran ke Bendahara...',
        icon: 'money',
        successMessage: 'Pengajuan setoran simpanan berhasil dikirim!',
      }
    )
  }

  // 4c. Verifikasi / Tolak Setoran Simpanan oleh Bendahara
  const verifySavingsDeposit = async (
    savingsId: string,
    isApproved: boolean,
    rejectionReason?: string
  ): Promise<void> => {
    return withActionLoading(
      async () => {
        const today = new Date().toISOString().split('T')[0]
        const target = savings.find((s) => s.id === savingsId)
        if (!target) return

        setSavings((prev) =>
          prev.map((s) =>
            s.id === savingsId
              ? {
                  ...s,
                  status: isApproved ? 'CONFIRMED' : 'DITOLAK',
                  verifiedAt: today,
                  rejectionReason: !isApproved ? (rejectionReason || 'Bukti transfer tidak valid/dana tidak masuk.') : undefined,
                }
              : s
          )
        )

        if (isApproved) {
          const cashIn: CashTransaction = {
            id: `CSH-${Date.now()}`,
            referenceNumber: `CSH-IN-SAV-${Date.now().toString().slice(-6)}`,
            type: 'INCOME',
            category: target.type === 'POKOK' ? 'SIMPANAN_POKOK' : (target.type === 'WAJIB' ? 'SIMPANAN_WAJIB' : 'SIMPANAN_SUKARELA'),
            amount: target.amount,
            date: today,
            description: `Penerimaan setoran ${target.type} ${target.referenceNumber} dari ${target.memberName} via ${target.paymentMethod || 'BANK'}`,
            relatedId: target.memberId,
            recordedBy: currentUser.name,
            source: target.source === 'KAS_TUNAI' ? 'KAS_TUNAI' : 'BANK',
          }
          setCashTransactions((prev) => [cashIn, ...prev])
          logAudit('VERIFY', 'SIMPANAN', savingsId, `Bendahara menyetujui setoran ${target.type} Rp${target.amount.toLocaleString('id-ID')} (${target.referenceNumber}).`)
        } else {
          logAudit('VERIFY', 'SIMPANAN', savingsId, `Bendahara menolak setoran ${target.referenceNumber}. Alasan: ${rejectionReason}`)
        }

        const backendId = savingsId.startsWith('SAV-') ? savingsId.replace('SAV-', '') : savingsId
        try {
          await savingsApi.verify(backendId, isApproved, rejectionReason)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend verify savings failed:', err)
        }
      },
      {
        title: isApproved ? 'Menyetujui Setoran Simpanan' : 'Menolak Setoran Simpanan',
        description: isApproved
          ? 'Memvalidasi mutasi dana masuk kas dan mengesahkan simpanan anggota...'
          : 'Mencatat penolakan setoran dan mengirim pemberitahuan...',
        icon: isApproved ? 'verify' : 'save',
        successMessage: isApproved ? 'Setoran simpanan berhasil diverifikasi dan disahkan!' : 'Setoran simpanan ditolak.',
      }
    )
  }

  // 5. Pengajuan Pinjaman Baru oleh Anggota
  const submitLoanApplication = async (loanData: {
    principalAmount: number
    tenorMonths: number
    purpose: string
  }) => {
    return withActionLoading(
      async () => {
        const loanNum = `PJM-2026-${String(loans.length + 1).padStart(3, '0')}`
        const today = new Date().toISOString().split('T')[0]
        const monthly = calculateMonthlyInstallment(loanData.principalAmount, loanData.tenorMonths)
        const adminFees = calculateTotalAdminFees(loanData.tenorMonths)

        const myProfile = members.find(
          (m) =>
            (m.userId && currentUser.id && String(m.userId) === String(currentUser.id)) ||
            (currentUser.memberId && String(m.id) === String(currentUser.memberId)) ||
            (currentUser.email && m.email && m.email.toLowerCase() === currentUser.email.toLowerCase())
        )
        const actualMemberId = myProfile ? myProfile.id : (currentUser.memberId || '1')
        const actualMemberNumber = myProfile ? myProfile.memberNumber : 'AGT-2024-001'
        const actualMemberName = myProfile ? myProfile.fullName : currentUser.name

        const newLoan: Loan = {
          id: `LOAN-${Date.now()}`,
          loanNumber: loanNum,
          memberId: actualMemberId,
          memberName: actualMemberName,
          memberNumber: actualMemberNumber,
          principalAmount: loanData.principalAmount,
          tenorMonths: loanData.tenorMonths,
          purpose: loanData.purpose,
          status: 'SUBMITTED',
          monthlyInstallment: monthly,
          totalRepayment: loanData.principalAmount + adminFees,
          totalAdminFees: adminFees,
          remainingBalance: loanData.principalAmount,
          paidBalance: 0,
          applicationDate: today,
          periods: generateLoanPeriods(today, loanData.tenorMonths),
          installments: generateInstallments(today, loanData.principalAmount, loanData.tenorMonths),
        }

        setLoans((prev) => [newLoan, ...prev])
        logAudit('CREATE', 'PINJAMAN', newLoan.id, `Pengajuan pinjaman baru ${loanNum} sebesar Rp${loanData.principalAmount.toLocaleString('id-ID')} diajukan oleh ${actualMemberName}.`)

        const rawMemberId = actualMemberId.startsWith('MEM-') ? actualMemberId.replace('MEM-', '') : actualMemberId
        try {
          await loansApi.apply({
            member_id: rawMemberId,
            principal_amount: loanData.principalAmount,
            tenor_months: loanData.tenorMonths,
            purpose: loanData.purpose,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend submit loan application failed:', err)
        }
      },
      {
        title: 'Mengajukan Pinjaman Dana',
        description: 'Mendaftarkan pengajuan pinjaman nihil-bunga ke sistem koperasi...',
        icon: 'money',
        successMessage: 'Pengajuan pinjaman berhasil dikirim untuk diproses pengurus!',
      }
    )
  }

  // 6. Review Pinjaman (oleh Sekretaris)
  const reviewLoan = async (loanId: string) => {
    return withActionLoading(
      async () => {
        const today = new Date().toISOString().split('T')[0]
        setLoans((prev) =>
          prev.map((l) =>
            l.id === loanId
              ? { ...l, status: 'UNDER_REVIEW', reviewedAt: today, reviewedBy: currentUser.name }
              : l
          )
        )
        logAudit('UPDATE', 'PINJAMAN', loanId, `Pemeriksaan kelayakan administrasi pinjaman ${loanId} oleh ${currentUser.name}.`)
      },
      {
        title: 'Memeriksa Administrasi Pinjaman',
        description: 'Sekretaris memvalidasi kelayakan berkas pengajuan pinjaman...',
        icon: 'verify',
        successMessage: 'Pinjaman masuk tahap verifikasi administrasi.',
      }
    )
  }

  // 7. Persetujuan Pinjaman (Alur Revisi Mitra: Dual-Approval)
  // 7.1 Verifikasi Kelayakan Kas oleh Bendahara
  const verifyLoanByBendahara = async (loanId: string, notes?: string) => {
    return withActionLoading(
      async () => {
        const today = new Date().toISOString().split('T')[0]
        setLoans((prev) =>
          prev.map((l) =>
            l.id === loanId
              ? {
                  ...l,
                  status: 'VERIFIED_BENDAHARA',
                  bendaharaVerifiedAt: today,
                  bendaharaVerifiedBy: currentUser.name,
                  bendaharaNotes: notes || 'Likuiditas kas mencukupi dan kelayakan anggota terverifikasi',
                }
              : l
          )
        )
        logAudit('VERIFY', 'PINJAMAN', loanId, `Verifikasi kelayakan kas & anggota pinjaman ${loanId} oleh Bendahara (${currentUser.name}). Diteruskan ke Ketua.`)

        const backendId = loanId.startsWith('LOAN-') ? loanId.replace('LOAN-', '') : loanId
        try {
          await loansApi.verifyBendahara(backendId)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend verify loan failed:', err)
        }
      },
      {
        title: 'Verifikasi Likuiditas Bendahara',
        description: 'Bendahara memverifikasi kesiapan kas dan kelayakan anggota...',
        icon: 'verify',
        successMessage: 'Pinjaman diverifikasi Bendahara! Diteruskan ke Ketua Koperasi.',
      }
    )
  }

  // 7.2 Persetujuan Final Pinjaman oleh Ketua
  const approveLoanByKetua = async (loanId: string, notes?: string) => {
    return withActionLoading(
      async () => {
        const today = new Date().toISOString().split('T')[0]
        setLoans((prev) =>
          prev.map((l) =>
            l.id === loanId
              ? {
                  ...l,
                  status: 'APPROVED_KETUA',
                  ketuaApprovedAt: today,
                  ketuaApprovedBy: currentUser.name,
                  ketuaNotes: notes || 'Disetujui untuk dicairkan oleh Bendahara',
                  approvedAt: today,
                  approvedBy: currentUser.name,
                }
              : l
          )
        )
        logAudit('APPROVE', 'PINJAMAN', loanId, `Persetujuan final pinjaman ${loanId} oleh Ketua (${currentUser.name}). Siap dicairkan.`)

        const backendId = loanId.startsWith('LOAN-') ? loanId.replace('LOAN-', '') : loanId
        try {
          await loansApi.approveKetua(backendId, 'APPROVED')
          await refreshAppData()
        } catch (err) {
          console.warn('Backend approve loan failed:', err)
        }
      },
      {
        title: 'Persetujuan Final Ketua Koperasi',
        description: 'Mengesahkan Surat Persetujuan Pinjaman (SPP) untuk pencairan dana...',
        icon: 'verify',
        successMessage: 'Pinjaman disetujui Ketua! Siap dicairkan oleh Bendahara.',
      }
    )
  }

  // Alias kompatibilitas
  const approveLoan = (loanId: string) => {
    return approveLoanByKetua(loanId)
  }

  // 8. Pencairan Pinjaman dari Kas/Bank (oleh Bendahara)
  const disburseLoanWithSource = async (loanId: string, source: 'KAS_TUNAI' | 'BANK' = 'KAS_TUNAI') => {
    return withActionLoading(
      async () => {
        const target = loans.find((l) => l.id === loanId)
        if (!target) return
        const today = new Date().toISOString().split('T')[0]

        setLoans((prev) =>
          prev.map((l) =>
            l.id === loanId
              ? {
                  ...l,
                  status: 'ACTIVE',
                  disbursedAt: today,
                  disbursedBy: currentUser.name,
                  fundSource: source,
                  periods: l.periods.map((p, idx) => (idx === 0 ? { ...p, adminFeePaid: true, adminFeePaidAt: today } : p)),
                }
              : l
          )
        )

        // Kas keluar pencairan dana
        const cashOut: CashTransaction = {
          id: `CSH-${Date.now()}-1`,
          referenceNumber: `CSH-OUT-${target.loanNumber}`,
          type: 'EXPENSE',
          category: 'PENCAIRAN_PINJAMAN',
          amount: target.principalAmount,
          date: today,
          description: `Pencairan dana pinjaman ${target.loanNumber} kepada ${target.memberName} (${source === 'BANK' ? 'Transfer Bank' : 'Kas Tunai'})`,
          relatedId: loanId,
          recordedBy: currentUser.name,
          source,
        }

        // Kas masuk admin fee periode 1 (Rp30.000)
        const cashInAdmin: CashTransaction = {
          id: `CSH-${Date.now()}-2`,
          referenceNumber: `CSH-ADM-${target.loanNumber}-P1`,
          type: 'INCOME',
          category: 'BIAYA_ADMIN_PINJAMAN',
          amount: COOPERATIVE_RULES.LOAN_ADMIN_FEE,
          date: today,
          description: `Biaya Administrasi Periode 1 Pinjaman ${target.loanNumber} (${target.memberName})`,
          relatedId: loanId,
          recordedBy: currentUser.name,
          source,
        }

        setCashTransactions((prev) => [cashInAdmin, cashOut, ...prev])
        logAudit('DISBURSE', 'PINJAMAN', loanId, `Pencairan pinjaman ${target.loanNumber} sebesar Rp${target.principalAmount.toLocaleString('id-ID')} via ${source} selesai. Kas diperbarui.`)

        const backendId = loanId.startsWith('LOAN-') ? loanId.replace('LOAN-', '') : loanId
        try {
          await loansApi.disburse(backendId)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend disburse loan failed:', err)
        }
      },
      {
        title: 'Mencairkan Dana Pinjaman',
        description: `Mencairkan dana melalui ${source === 'BANK' ? 'Transfer Bank' : 'Kas Tunai'} dan membukukan mutasi...`,
        icon: 'money',
        successMessage: 'Pencairan dana pinjaman berhasil diselesaikan dan dibukukan!',
      }
    )
  }

  // Alias kompatibilitas
  const disburseLoan = (loanId: string) => {
    return disburseLoanWithSource(loanId, 'KAS_TUNAI')
  }

  // 9. Pembayaran Cicilan Bulanan
  const payInstallment = async (loanId: string, installmentId: string) => {
    return withActionLoading(
      async () => {
        const targetLoan = loans.find((l) => l.id === loanId)
        if (!targetLoan) return
        const today = new Date().toISOString().split('T')[0]

        let paidAmount = 0
        const updatedInstallments = targetLoan.installments.map((ins) => {
          if (ins.id === installmentId) {
            paidAmount = ins.amount
            return {
              ...ins,
              paidAmount: ins.amount,
              paidAt: today,
              status: 'PAID' as const,
            }
          }
          return ins
        })

        const newRemaining = Math.max(0, targetLoan.remainingBalance - paidAmount)
        const newPaid = targetLoan.paidBalance + paidAmount
        const isPaidOff = newRemaining === 0

        const updatedLoan: Loan = {
          ...targetLoan,
          remainingBalance: newRemaining,
          paidBalance: newPaid,
          status: isPaidOff ? 'PAID_OFF' : targetLoan.status,
          completedAt: isPaidOff ? today : undefined,
          installments: updatedInstallments,
        }

        setLoans((prev) => prev.map((l) => (l.id === loanId ? updatedLoan : l)))

        const cashIn: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: `CSH-INS-${Date.now().toString().slice(-6)}`,
          type: 'INCOME',
          category: 'PEMBAYARAN_CICILAN',
          amount: paidAmount,
          date: today,
          description: `Pembayaran cicilan angsuran pinjaman ${targetLoan.loanNumber} (${targetLoan.memberName})`,
          relatedId: loanId,
          recordedBy: currentUser.name,
        }
        setCashTransactions((prev) => [cashIn, ...prev])

        logAudit('UPDATE', 'PINJAMAN', loanId, `Pembayaran cicilan Rp${paidAmount.toLocaleString('id-ID')} untuk pinjaman ${targetLoan.loanNumber}. Sisa saldo: Rp${newRemaining.toLocaleString('id-ID')}`)
      },
      {
        title: 'Mencatat Pembayaran Cicilan',
        description: 'Memperbarui jadwal angsuran dan membukukan mutasi kas masuk...',
        icon: 'money',
        successMessage: 'Pembayaran cicilan angsuran berhasil dicatat!',
      }
    )
  }

  // 10. Eksekusi Perpanjangan Periode Pinjaman (Loan Extension)
  // Aturan Kritis: Tanpa denda keterlambatan! Hanya biaya admin periode baru Rp30.000.
  const extendLoan = async (loanId: string) => {
    return withActionLoading(
      async () => {
        const targetLoan = loans.find((l) => l.id === loanId)
        if (!targetLoan) return

        const { updatedLoan, newAdminFeeAmount, auditDescription } = executeLoanPeriodExtension(
          targetLoan,
          currentUser.name
        )

        setLoans((prev) => prev.map((l) => (l.id === loanId ? updatedLoan : l)))

        // Catat biaya admin Rp30.000 masuk kas koperasi
        const today = new Date().toISOString().split('T')[0]
        const cashInAdmin: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: `CSH-EXT-${targetLoan.loanNumber}-P${updatedLoan.periods.length}`,
          type: 'INCOME',
          category: 'BIAYA_ADMIN_PINJAMAN',
          amount: newAdminFeeAmount,
          date: today,
          description: `Biaya Administrasi Perpanjangan Periode ${updatedLoan.periods.length} Pinjaman ${targetLoan.loanNumber} (Nihil Denda)`,
          relatedId: loanId,
          recordedBy: currentUser.name,
        }
        setCashTransactions((prev) => [cashInAdmin, ...prev])

        logAudit('EXTEND', 'PINJAMAN', loanId, auditDescription)
      },
      {
        title: 'Perpanjangan Periode Pinjaman',
        description: 'Menerbitkan periode perpanjangan baru nihil-denda dan mencatat biaya admin...',
        icon: 'sync',
        successMessage: 'Perpanjangan periode pinjaman berhasil diproses!',
      }
    )
  }

  // 11. Tambah Transaksi Kas Manual
  const addCashTransaction = async (
    data: Omit<CashTransaction, 'id' | 'referenceNumber' | 'recordedBy'>
  ) => {
    return withActionLoading(
      async () => {
        const ref = `CSH-${Date.now().toString().slice(-6)}`
        const newCash: CashTransaction = {
          ...data,
          id: `CSH-${Date.now()}`,
          referenceNumber: ref,
          recordedBy: currentUser.name,
        }
        setCashTransactions((prev) => [newCash, ...prev])
        logAudit('CREATE', 'KAS', newCash.id, `Pencatatan kas ${data.type}: Rp${data.amount.toLocaleString('id-ID')} (${data.description})`)
      },
      {
        title: 'Mencatat Transaksi Kas',
        description: 'Menyimpan mutasi kas masuk/keluar ke buku kas koperasi...',
        icon: 'money',
        successMessage: 'Transaksi kas berhasil dicatat!',
      }
    )
  }

  // 12. Manajemen Pembayaran Angsuran QRIS / Transfer
  const submitInstallmentPayment = async (data: {
    loanId: string
    amount: number
    method: PaymentMethod
    proofImage?: string
    notes?: string
  }) => {
    return withActionLoading(
      async () => {
        const targetLoan = loans.find((l) => l.id === data.loanId)
        if (!targetLoan) return
        const newPayment: InstallmentPayment = {
          id: `BYR-${Date.now()}`,
          paymentNumber: `BYR-2026-${String(installmentPayments.length + 1).padStart(3, '0')}`,
          loanId: data.loanId,
          memberId: targetLoan.memberId,
          memberName: targetLoan.memberName,
          amount: data.amount,
          method: data.method,
          proofImage: data.proofImage,
          status: 'PENDING_VERIFIKASI',
          submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
          notes: data.notes,
        }
        setInstallmentPayments((prev) => [newPayment, ...prev])
        logAudit('CREATE', 'PINJAMAN', newPayment.id, `Pengajuan pembayaran angsuran Rp${data.amount.toLocaleString('id-ID')} via ${data.method} oleh ${targetLoan.memberName}. Menunggu verifikasi Bendahara.`)

        const backendLoanId = data.loanId.startsWith('LOAN-') ? data.loanId.replace('LOAN-', '') : data.loanId
        try {
          await loansApi.submitPayment(backendLoanId, {
            amount: data.amount,
            method: data.method === 'TRANSFER_BANK' ? 'BANK_TRANSFER' : data.method,
            proof_image_url: data.proofImage,
            notes: data.notes,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend submit payment failed:', err)
        }
      },
      {
        title: 'Mengirim Bukti Pembayaran Angsuran',
        description: 'Mengunggah bukti setoran angsuran untuk diverifikasi oleh Bendahara...',
        icon: 'money',
        successMessage: 'Bukti pembayaran angsuran berhasil dikirim!',
      }
    )
  }

  const verifyInstallmentPayment = async (paymentId: string, isApproved: boolean, rejectionReason?: string) => {
    return withActionLoading(
      async () => {
        const today = new Date().toISOString().split('T')[0]
        const payTarget = installmentPayments.find((p) => p.id === paymentId)
        if (!payTarget) return

        if (!isApproved) {
          setInstallmentPayments((prev) =>
            prev.map((p) =>
              p.id === paymentId
                ? {
                    ...p,
                    status: 'DITOLAK',
                    verifiedAt: today,
                    verifiedBy: currentUser.name,
                    rejectionReason: rejectionReason || 'Bukti transfer tidak valid atau dana belum masuk',
                  }
                : p
            )
          )
          logAudit('UPDATE', 'PINJAMAN', paymentId, `Pembayaran angsuran ${paymentId} DITOLAK oleh Bendahara (${currentUser.name}): ${rejectionReason}`)

          const backendPaymentId = paymentId.startsWith('BYR-') ? paymentId.replace('BYR-', '') : paymentId
          try {
            await loansApi.verifyPayment(backendPaymentId, false, rejectionReason)
            await refreshAppData()
          } catch (err) {
            console.warn('Backend reject payment failed:', err)
          }
          return
        }

        // Setujui pembayaran
        setInstallmentPayments((prev) =>
          prev.map((p) =>
            p.id === paymentId
              ? {
                  ...p,
                  status: 'TERVERIFIKASI',
                  verifiedAt: today,
                  verifiedBy: currentUser.name,
                }
              : p
          )
        )

        // Update loan balance
        const targetLoan = loans.find((l) => l.id === payTarget.loanId)
        if (targetLoan) {
          const newRemaining = Math.max(0, targetLoan.remainingBalance - payTarget.amount)
          const newPaid = targetLoan.paidBalance + payTarget.amount
          const isPaidOff = newRemaining === 0

          let remainingDeduction = payTarget.amount
          const updatedInstallments = targetLoan.installments.map((ins) => {
            if (remainingDeduction > 0 && ins.status !== 'PAID') {
              const unpaidOnSchedule = ins.amount - (ins.paidAmount || 0)
              if (remainingDeduction >= unpaidOnSchedule) {
                remainingDeduction -= unpaidOnSchedule
                return { ...ins, paidAmount: ins.amount, paidAt: today, status: 'PAID' as const }
              } else {
                const partialPaid = (ins.paidAmount || 0) + remainingDeduction
                remainingDeduction = 0
                return { ...ins, paidAmount: partialPaid, paidAt: today }
              }
            }
            return ins
          })

          setLoans((prev) =>
            prev.map((l) =>
              l.id === payTarget.loanId
                ? {
                    ...l,
                    remainingBalance: newRemaining,
                    paidBalance: newPaid,
                    status: isPaidOff ? 'PAID_OFF' : l.status,
                    completedAt: isPaidOff ? today : undefined,
                    installments: updatedInstallments,
                  }
                : l
            )
          )
        }

        // Catat kas masuk dari pembayaran QRIS / Bank
        const cashIn: CashTransaction = {
          id: `CSH-${Date.now()}`,
          referenceNumber: `CSH-QRIS-${Date.now().toString().slice(-6)}`,
          type: 'INCOME',
          category: 'PEMBAYARAN_CICILAN',
          amount: payTarget.amount,
          date: today,
          description: `Pembayaran angsuran pinjaman ${payTarget.loanId} (${payTarget.memberName}) via ${payTarget.method}`,
          relatedId: payTarget.loanId,
          recordedBy: currentUser.name,
          source: payTarget.method === 'TUNAI' ? 'KAS_TUNAI' : 'BANK',
        }
        setCashTransactions((prev) => [cashIn, ...prev])

        logAudit('VERIFY', 'PINJAMAN', paymentId, `Verifikasi pembayaran ${payTarget.paymentNumber} Rp${payTarget.amount.toLocaleString('id-ID')} via ${payTarget.method} berhasil. Kas masuk tercatat.`)

        const backendPaymentId = paymentId.startsWith('BYR-') ? paymentId.replace('BYR-', '') : paymentId
        try {
          await loansApi.verifyPayment(backendPaymentId, true)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend verify payment failed:', err)
        }
      },
      {
        title: isApproved ? 'Verifikasi Pembayaran Angsuran' : 'Menolak Bukti Angsuran',
        description: isApproved
          ? 'Memvalidasi pembayaran angsuran pinjaman dan mengurangi sisa pokok...'
          : 'Menolak bukti pembayaran angsuran dan memberikan catatan koreksi...',
        icon: isApproved ? 'verify' : 'money',
        successMessage: isApproved ? 'Pembayaran angsuran berhasil disahkan!' : 'Pembayaran angsuran ditolak.',
      }
    )
  }

  // 13. CRUD Inventaris Koperasi
  const addInventoryItem = async (item: Omit<InventoryItem, 'id'>) => {
    return withActionLoading(
      async () => {
        const newItem: InventoryItem = {
          ...item,
          id: `INV-${Date.now()}`,
        }
        setInventoryItems((prev) => [newItem, ...prev])
        logAudit('CREATE', 'INVENTARIS', newItem.id, `Penambahan aset inventaris: ${newItem.name} (${newItem.quantity} ${newItem.unit}) senilai Rp${newItem.purchasePrice.toLocaleString('id-ID')}.`)

        try {
          await inventoryApi.create({
            item_code: item.itemCode,
            name: item.name,
            category: item.category,
            quantity: item.quantity,
            unit: item.unit,
            condition: item.condition,
            purchase_price: item.purchasePrice,
            purchase_date: item.purchaseDate,
            location: item.location,
            pic: item.pic,
            notes: item.notes,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend add inventory item failed:', err)
        }
      },
      {
        title: 'Menambahkan Aset Inventaris',
        description: 'Menyimpan rincian aset dan logistik inventaris koperasi...',
        icon: 'save',
        successMessage: 'Aset inventaris berhasil ditambahkan!',
      }
    )
  }

  const updateInventoryItem = async (id: string, item: Partial<InventoryItem>) => {
    return withActionLoading(
      async () => {
        setInventoryItems((prev) => prev.map((inv) => (inv.id === id ? { ...inv, ...item } : inv)))
        logAudit('UPDATE', 'INVENTARIS', id, `Pembaruan data inventaris ${id}.`)

        const backendId = id.startsWith('INV-') ? id.replace('INV-', '') : id
        try {
          await inventoryApi.update(backendId, {
            name: item.name,
            category: item.category,
            quantity: item.quantity,
            unit: item.unit,
            condition: item.condition,
            purchase_price: item.purchasePrice,
            purchase_date: item.purchaseDate,
            location: item.location,
            pic: item.pic,
            notes: item.notes,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend update inventory item failed:', err)
        }
      },
      {
        title: 'Memperbarui Aset Inventaris',
        description: 'Menyimpan perubahan data aset inventaris...',
        icon: 'save',
        successMessage: 'Data inventaris berhasil diperbarui!',
      }
    )
  }

  const deleteInventoryItem = async (id: string) => {
    return withActionLoading(
      async () => {
        const target = inventoryItems.find((inv) => inv.id === id)
        setInventoryItems((prev) => prev.filter((inv) => inv.id !== id))
        logAudit('DELETE', 'INVENTARIS', id, `Penghapusan aset inventaris: ${target?.name || id}.`)

        const backendId = id.startsWith('INV-') ? id.replace('INV-', '') : id
        try {
          await inventoryApi.delete(backendId)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend delete inventory item failed:', err)
        }
      },
      {
        title: 'Menghapus Aset Inventaris',
        description: 'Menghapus aset dari daftar pencatatan logistik...',
        icon: 'delete',
        successMessage: 'Aset inventaris berhasil dihapus!',
      }
    )
  }

  // 14. CMS Landing Page
  const updateCmsContent = async (content: Partial<CmsContent>, skipLoading = false) => {
    const runUpdate = async () => {
      setCmsContent((prev) => {
        const updated: CmsContent = {
          ...prev,
          ...content,
          hero: content.hero ? { ...prev.hero, ...content.hero } : prev.hero,
          about: content.about ? { ...prev.about, ...content.about } : prev.about,
          contact: content.contact ? { ...prev.contact, ...content.contact } : prev.contact,
          faqs: content.faqs !== undefined ? content.faqs : prev.faqs,
          officers: content.officers !== undefined ? content.officers : prev.officers,
          services: content.services !== undefined ? content.services : prev.services,
          gallery: content.gallery !== undefined ? content.gallery : prev.gallery,
        }
        try {
          localStorage.setItem('koperasi_cms_content', JSON.stringify(updated))
        } catch (e) {
          console.warn('Failed saving cmsContent to localStorage', e)
        }
        return updated
      })
      logAudit('UPDATE', 'CMS', 'CMS-PAGE', `Pembaruan konten landing page website oleh ${currentUser.name}.`)

      // Sinkronisasi ke REST API backend jika tersedia
      try {
        if (content.logoUrl) {
          await cmsApi.updateBranding({ logo_url: content.logoUrl })
        }
        if (content.hero) {
          await cmsApi.updateHero({
            badge: content.hero.badge,
            title_line1: content.hero.titleLine1,
            title_highlight: content.hero.titleHighlight,
            title_line2: content.hero.titleLine2,
            description: content.hero.description,
            cta_text: content.hero.ctaText,
            image_url: content.hero.imageUrl,
            member_count_badge: content.hero.memberCountBadge,
            tagline_badge: content.hero.taglineBadge,
          })
        }
        if (content.about) {
          await cmsApi.updateAbout({
            badge: content.about.badge,
            headline: content.about.headline,
            description: content.about.description,
            image_url: content.about.imageUrl,
            image_caption: content.about.imageCaption,
            legal_number: content.about.legalNumber,
            legal_date: content.about.legalDate,
            jurisdiction: content.about.jurisdiction,
            foundation_principle: content.about.foundationPrinciple,
            vision: content.about.vision,
          })
        }
        if (content.contact) {
          await cmsApi.updateContact({
            address: content.contact.address,
            phone: content.contact.phone,
            whatsapp: content.contact.whatsapp,
            email: content.contact.email,
            operating_hours: content.contact.operatingHours,
            google_maps_url: content.contact.googleMapsUrl,
          })
        }
      } catch (err) {
        console.warn('CMS API update partial warning:', err)
      }
    }

    if (skipLoading) {
      return await runUpdate()
    }

    return withActionLoading(
      runUpdate,
      {
        title: 'Menyimpan Konten CMS',
        description: 'Mempublikasikan perubahan informasi dan tampilan landing page...',
        icon: 'save',
        successMessage: 'Perubahan konten halaman berhasil disimpan dan dipublikasikan!',
      }
    )
  }

  // 15. Input Anggota Lama Manual (oleh Sekretaris) & Impor Data Mitra
  const addExistingMemberManual = async (
    memberData: Partial<Member> & {
      simpananWajibAmount?: number
      simpananSukarelaAmount?: number
      source?: 'KAS_TUNAI' | 'BANK'
      syncCash?: boolean
    }
  ) => {
    return withActionLoading(
      async () => {
        const timestamp = Date.now()
        const newId = `MEM-LEGACY-${timestamp.toString().slice(-4)}`
        const memberNum =
          memberData.memberNumber || `AGT-LAMA-${String(members.length + 1).padStart(3, '0')}`
        const paidAmount = memberData.simpananPokokPaidAmount ?? 1_000_000
        const isUnlocked = paidAmount >= 500_000
        const spStatus = paidAmount >= 1_000_000 ? 'PAID_FULL' : isUnlocked ? 'PARTIAL_500K' : 'UNPAID'
        const regDate = memberData.registrationDate || new Date().toISOString().split('T')[0]
        const source = memberData.source || 'BANK'

        const newMember: Member = {
          id: newId,
          memberNumber: memberNum,
          userId: `USR-LEGACY-${timestamp.toString().slice(-4)}`,
          fullName: memberData.fullName || 'Anggota Historis',
          nik: memberData.nik || '3171000000000000',
          email: memberData.email || 'anggota.lama@koperasi.id',
          phone: memberData.phone || '08120000000',
          address: memberData.address || 'Alamat Anggota Lama',
          occupation: memberData.occupation || 'Wiraswasta',
          birthDate: memberData.birthDate || '1980-01-01',
          birthPlace: memberData.birthPlace || 'Jakarta',
          gender: memberData.gender || 'Laki-laki',
          status: 'ACTIVE',
          registrationDate: regDate,
          verifiedAt: regDate,
          verifiedBy: currentUser.name,
          activatedAt: regDate,
          simpananPokokPaid: true,
          simpananPokokPaidAmount: paidAmount,
          simpananPokokStatus: spStatus,
          isLoanFeatureUnlocked: isUnlocked,
          isLegacyMember: true,
        }

        const newSavings: SavingsTransaction[] = []

        // Simpanan Pokok
        if (paidAmount > 0) {
          newSavings.push({
            id: `SAV-POKOK-${timestamp}`,
            referenceNumber: `SP-LEGACY-${memberNum.replace(/[^A-Za-z0-9]/g, '')}`,
            memberId: newId,
            memberName: newMember.fullName,
            memberNumber: memberNum,
            type: 'POKOK',
            amount: paidAmount,
            status: 'CONFIRMED',
            paymentMethod: source === 'BANK' ? 'TRANSFER_BANK' : 'KAS_TUNAI',
            transactionDate: regDate,
            recordedBy: currentUser.name,
            notes: `Saldo Simpanan Pokok awal anggota lama (${newMember.fullName}).`,
          })
        }

        // Simpanan Wajib
        const wajibAmount = memberData.simpananWajibAmount || 0
        if (wajibAmount > 0) {
          newSavings.push({
            id: `SAV-WAJIB-${timestamp + 1}`,
            referenceNumber: `SW-LEGACY-${memberNum.replace(/[^A-Za-z0-9]/g, '')}`,
            memberId: newId,
            memberName: newMember.fullName,
            memberNumber: memberNum,
            type: 'WAJIB',
            amount: wajibAmount,
            status: 'CONFIRMED',
            paymentMethod: source === 'BANK' ? 'TRANSFER_BANK' : 'KAS_TUNAI',
            transactionDate: regDate,
            recordedBy: currentUser.name,
            notes: `Akumulasi Simpanan Wajib historis anggota lama (${newMember.fullName}).`,
          })
        }

        // Simpanan Sukarela
        const sukarelaAmount = memberData.simpananSukarelaAmount || 0
        if (sukarelaAmount > 0) {
          newSavings.push({
            id: `SAV-SUKARELA-${timestamp + 2}`,
            referenceNumber: `SS-LEGACY-${memberNum.replace(/[^A-Za-z0-9]/g, '')}`,
            memberId: newId,
            memberName: newMember.fullName,
            memberNumber: memberNum,
            type: 'SUKARELA',
            amount: sukarelaAmount,
            status: 'CONFIRMED',
            paymentMethod: source === 'BANK' ? 'TRANSFER_BANK' : 'KAS_TUNAI',
            transactionDate: regDate,
            recordedBy: currentUser.name,
            notes: `Simpanan Sukarela historis anggota lama (${newMember.fullName}).`,
          })
        }

        // Sinkronisasi Kas
        const newCash: CashTransaction[] = []
        if (memberData.syncCash) {
          const totalNominal = paidAmount + wajibAmount + sukarelaAmount
          if (totalNominal > 0) {
            newCash.push({
              id: `CSH-LEGACY-${timestamp}`,
              referenceNumber: `CSH-LEGACY-${timestamp.toString().slice(-4)}`,
              type: 'INCOME',
              category: 'SIMPANAN_POKOK',
              amount: totalNominal,
              date: regDate,
              description: `Penerimaan Setoran Migrasi Anggota Lama: ${newMember.fullName} (${memberNum})`,
              relatedId: newId,
              recordedBy: currentUser.name,
              source,
            })
          }
        }

        setMembers((prev) => [newMember, ...prev])
        if (newSavings.length > 0) {
          setSavings((prev) => [...newSavings, ...prev])
        }
        if (newCash.length > 0) {
          setCashTransactions((prev) => [...newCash, ...prev])
        }

        logAudit(
          'CREATE',
          'ANGGOTA',
          newId,
          `Pencatatan data anggota lama secara manual: ${newMember.fullName} (${newMember.memberNumber}), Pokok: Rp${paidAmount.toLocaleString('id-ID')}, Wajib: Rp${wajibAmount.toLocaleString('id-ID')}.`
        )
      },
      {
        title: 'Mencatat Anggota Historis',
        description: 'Mendaftarkan data anggota lama dan membukukan simpanan pokok & wajib...',
        icon: 'member',
        successMessage: 'Data anggota lama & simpanan berhasil dibukukan ke sistem!',
      }
    )
  }

  const importLegacyData = async (importedMembers: Partial<Member>[], initialCash?: number) => {
    return withActionLoading(
      async () => {
        if (importedMembers.length > 0) {
          const formatted: Member[] = importedMembers.map((m, idx) => ({
            id: `MEM-IMP-${Date.now()}-${idx}`,
            memberNumber: m.memberNumber || `AGT-IMP-${String(idx + 1).padStart(3, '0')}`,
            userId: `USR-IMP-${idx}`,
            fullName: m.fullName || `Anggota Impor ${idx + 1}`,
            nik: m.nik || '3171000000000000',
            email: m.email || `impor${idx}@koperasi.id`,
            phone: m.phone || '08120000000',
            address: m.address || 'Jakarta',
            occupation: m.occupation || 'Wiraswasta',
            birthDate: m.birthDate || '1985-01-01',
            birthPlace: m.birthPlace || 'Jakarta',
            gender: m.gender || 'Laki-laki',
            status: 'ACTIVE',
            registrationDate: m.registrationDate || '2023-01-01',
            activatedAt: m.activatedAt || '2023-01-01',
            simpananPokokPaid: true,
            simpananPokokPaidAmount: m.simpananPokokPaidAmount || 1_000_000,
            simpananPokokStatus: (m.simpananPokokPaidAmount || 1_000_000) >= 1_000_000 ? 'PAID_FULL' : 'PARTIAL_500K',
            isLoanFeatureUnlocked: true,
            isLegacyMember: true,
          }))
          setMembers((prev) => [...formatted, ...prev])
          logAudit('CREATE', 'ANGGOTA', 'IMPORT', `Berhasil mengimpor ${importedMembers.length} data anggota lama mitra.`)
        }

        if (initialCash && initialCash > 0) {
          const cashInit: CashTransaction = {
            id: `CSH-INIT-${Date.now()}`,
            referenceNumber: `CSH-INIT-${Date.now().toString().slice(-4)}`,
            type: 'INCOME',
            category: 'OPERASIONAL_MASUK',
            amount: initialCash,
            date: new Date().toISOString().split('T')[0],
            description: 'Pencatatan Saldo Awal Kas & Bank Koperasi Mitra',
            recordedBy: currentUser.name,
            source: 'BANK',
          }
          setCashTransactions((prev) => [cashInit, ...prev])
          logAudit('CREATE', 'KAS', cashInit.id, `Pencatatan saldo awal keuangan mitra: Rp${initialCash.toLocaleString('id-ID')}.`)
        }
      },
      {
        title: 'Mengimpor Data Historis Mitra',
        description: `Mengimpor ${importedMembers.length} arsip data anggota dan saldo awal keuangan...`,
        icon: 'sync',
        successMessage: 'Data arsip anggota lama berhasil diimpor ke sistem!',
      }
    )
  }

  // Impor Massal Anggota Lama beserta Simpanan Pokok & Wajib dari File Excel / CSV
  const importLegacyMembersWithSavings = async (
    items: RawMemberExcelRow[],
    options?: {
      syncToCashBalance?: boolean
      defaultCashSource?: 'KAS_TUNAI' | 'BANK'
    }
  ) => {
    return withActionLoading(
      async () => {
        if (!items || items.length === 0) return

        const timestamp = Date.now()
        const newMemberList: Member[] = []
        const newSavingsList: SavingsTransaction[] = []
        let totalPokok = 0
        let totalWajib = 0
        let totalSukarela = 0

        items.forEach((item, idx) => {
          const memberId = `MEM-IMP-${timestamp}-${idx}`
          const memberNumber =
            item.nomorAnggota || `AGT-LAMA-${String(members.length + idx + 1).padStart(3, '0')}`
          const spAmount = item.simpananPokok ?? 1_000_000
          const swAmount = item.simpananWajib ?? 0
          const ssAmount = item.simpananSukarela ?? 0
          const paymentMethod = item.metodePenyetoran || options?.defaultCashSource || 'BANK'
          const regDate = item.tanggalBergabung || new Date().toISOString().split('T')[0]

          const memberObj: Member = {
            id: memberId,
            memberNumber,
            userId: `USR-IMP-${timestamp}-${idx}`,
            fullName: item.namaLengkap,
            nik: item.nik,
            email: item.email || `anggota.${item.nik.slice(-4)}@koperasi.id`,
            phone: item.noHp || '08120000000',
            address: item.alamat || 'Kabupaten Indramayu',
            occupation: item.pekerjaan || 'Wiraswasta',
            birthDate: item.tanggalLahir || '1985-01-01',
            birthPlace: item.tempatLahir || 'Indramayu',
            gender: item.jenisKelamin || 'Laki-laki',
            status: 'ACTIVE',
            registrationDate: regDate,
            verifiedAt: regDate,
            verifiedBy: currentUser.name,
            activatedAt: regDate,
            simpananPokokPaid: true,
            simpananPokokPaidAmount: spAmount,
            simpananPokokStatus: spAmount >= 1_000_000 ? 'PAID_FULL' : 'PARTIAL_500K',
            isLoanFeatureUnlocked: spAmount >= 500_000,
            isLegacyMember: true,
          }
          newMemberList.push(memberObj)

          // Mutasi Simpanan Pokok
          if (spAmount > 0) {
            totalPokok += spAmount
            newSavingsList.push({
              id: `SAV-IMP-SP-${timestamp}-${idx}`,
              referenceNumber: `SP-IMP-${memberNumber.replace(/[^A-Za-z0-9]/g, '')}`,
              memberId,
              memberName: item.namaLengkap,
              memberNumber,
              type: 'POKOK',
              amount: spAmount,
              status: 'CONFIRMED',
              paymentMethod: paymentMethod === 'KAS_TUNAI' ? 'KAS_TUNAI' : 'TRANSFER_BANK',
              transactionDate: regDate,
              recordedBy: currentUser.name,
              notes: item.keterangan || 'Saldo Migrasi Simpanan Pokok Anggota Historis (Impor Excel)',
            })
          }

          // Mutasi Simpanan Wajib
          if (swAmount > 0) {
            totalWajib += swAmount
            newSavingsList.push({
              id: `SAV-IMP-SW-${timestamp}-${idx}`,
              referenceNumber: `SW-IMP-${memberNumber.replace(/[^A-Za-z0-9]/g, '')}`,
              memberId,
              memberName: item.namaLengkap,
              memberNumber,
              type: 'WAJIB',
              amount: swAmount,
              status: 'CONFIRMED',
              paymentMethod: paymentMethod === 'KAS_TUNAI' ? 'KAS_TUNAI' : 'TRANSFER_BANK',
              transactionDate: regDate,
              recordedBy: currentUser.name,
              notes: item.keterangan || 'Saldo Migrasi Akumulasi Simpanan Wajib Anggota Historis (Impor Excel)',
            })
          }

          // Mutasi Simpanan Sukarela
          if (ssAmount > 0) {
            totalSukarela += ssAmount
            newSavingsList.push({
              id: `SAV-IMP-SS-${timestamp}-${idx}`,
              referenceNumber: `SS-IMP-${memberNumber.replace(/[^A-Za-z0-9]/g, '')}`,
              memberId,
              memberName: item.namaLengkap,
              memberNumber,
              type: 'SUKARELA',
              amount: ssAmount,
              status: 'CONFIRMED',
              paymentMethod: paymentMethod === 'KAS_TUNAI' ? 'KAS_TUNAI' : 'TRANSFER_BANK',
              transactionDate: regDate,
              recordedBy: currentUser.name,
              notes: item.keterangan || 'Saldo Migrasi Simpanan Sukarela Anggota Historis (Impor Excel)',
            })
          }
        })

        // Sinkronisasi otomatis ke Arus Kas
        const newCashList: CashTransaction[] = []
        if (options?.syncToCashBalance) {
          const cashSource = options.defaultCashSource || 'BANK'
          if (totalPokok > 0) {
            newCashList.push({
              id: `CSH-IMP-SP-${timestamp}`,
              referenceNumber: `CSH-SP-${timestamp.toString().slice(-4)}`,
              type: 'INCOME',
              category: 'SIMPANAN_POKOK',
              amount: totalPokok,
              date: new Date().toISOString().split('T')[0],
              description: `Penerimaan Simpanan Pokok Migrasi Massal (${newMemberList.length} Anggota)`,
              recordedBy: currentUser.name,
              source: cashSource,
            })
          }
          if (totalWajib > 0) {
            newCashList.push({
              id: `CSH-IMP-SW-${timestamp}`,
              referenceNumber: `CSH-SW-${timestamp.toString().slice(-4)}`,
              type: 'INCOME',
              category: 'SIMPANAN_WAJIB',
              amount: totalWajib,
              date: new Date().toISOString().split('T')[0],
              description: `Penerimaan Akumulasi Simpanan Wajib Migrasi Massal (${newMemberList.length} Anggota)`,
              recordedBy: currentUser.name,
              source: cashSource,
            })
          }
          if (totalSukarela > 0) {
            newCashList.push({
              id: `CSH-IMP-SS-${timestamp}`,
              referenceNumber: `CSH-SS-${timestamp.toString().slice(-4)}`,
              type: 'INCOME',
              category: 'OPERASIONAL_MASUK',
              amount: totalSukarela,
              date: new Date().toISOString().split('T')[0],
              description: `Penerimaan Simpanan Sukarela Migrasi Massal (${newMemberList.length} Anggota)`,
              recordedBy: currentUser.name,
              source: cashSource,
            })
          }
        }

        setMembers((prev) => [...newMemberList, ...prev])
        setSavings((prev) => [...newSavingsList, ...prev])
        if (newCashList.length > 0) {
          setCashTransactions((prev) => [...newCashList, ...prev])
        }

        logAudit(
          'CREATE',
          'ANGGOTA',
          'IMPORT_EXCEL',
          `Berhasil mengimpor massal ${newMemberList.length} data anggota lama beserta simpanan (Pokok: Rp${totalPokok.toLocaleString('id-ID')}, Wajib: Rp${totalWajib.toLocaleString('id-ID')}).`
        )
      },
      {
        title: 'Mengimpor Data Anggota & Simpanan',
        description: `Memproses ${items.length} data anggota lama dan membukukan mutasi simpanan ke buku besar...`,
        icon: 'sync',
        successMessage: `Berhasil mengimpor ${items.length} data anggota lama beserta seluruh simpanannya!`,
      }
    )
  }

  // --- MANAJEMEN PENGURUS (Superadmin/Ketua) ---
  const addOfficer = async (data: Omit<Officer, 'id' | 'appointedAt'>) => {
    return withActionLoading(
      async () => {
        const newId = `OFF-${String(officers.length + 1).padStart(3, '0')}`
        const appointedDate = new Date().toISOString().split('T')[0]
        const newOfficer: Officer = {
          ...data,
          id: newId,
          appointedAt: appointedDate,
          mustChangePassword: data.mustChangePassword ?? true,
        }
        setOfficers((prev) => [newOfficer, ...prev])
        logAudit(
          'CREATE',
          'PENGURUS',
          newId,
          `Ketua membuat akun pengurus baru: ${data.fullName} (${data.positionTitle} - Peran: ${data.role}). Diberikan username: ${data.username} & password awal sementara.`
        )

        try {
          await officersApi.create({
            name: data.fullName,
            username: data.username,
            email: data.email,
            phone: data.phone,
            position_title: data.positionTitle,
            role: data.role,
            sk_number: data.skNumber,
            term_start_year: data.termStartYear,
            term_end_year: data.termEndYear,
            initial_password: data.initialPassword,
            member_id: data.memberId ? data.memberId.replace('MEM-', '') : null,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend create officer failed:', err)
        }
      },
      {
        title: 'Menambahkan Akun Pengurus',
        description: 'Membuat akun pengurus baru dan menerbitkan kredensial awal...',
        icon: 'member',
        successMessage: 'Akun kepengurusan berhasil dibuat!',
      }
    )
  }

  const updateOfficer = async (id: string, data: Partial<Officer>) => {
    return withActionLoading(
      async () => {
        setOfficers((prev) =>
          prev.map((o) => (o.id === id ? { ...o, ...data } : o))
        )
        const target = officers.find((o) => o.id === id)
        logAudit(
          'UPDATE',
          'PENGURUS',
          id,
          `Ketua memperbarui data kepengurusan: ${data.fullName || target?.fullName} (${data.positionTitle || target?.positionTitle}).`
        )

        const backendId = id.startsWith('OFF-') ? id.replace('OFF-', '') : id
        try {
          await officersApi.update(backendId, {
            position_title: data.positionTitle,
            sk_number: data.skNumber,
            term_start_year: data.termStartYear,
            term_end_year: data.termEndYear,
          })
          await refreshAppData()
        } catch (err) {
          console.warn('Backend update officer failed:', err)
        }
      },
      {
        title: 'Memperbarui Data Pengurus',
        description: 'Menyimpan perubahan jabatan dan SK kepengurusan...',
        icon: 'save',
        successMessage: 'Data kepengurusan berhasil diperbarui!',
      }
    )
  }

  const resetOfficerPassword = async (id: string, newInitialPassword: string) => {
    return withActionLoading(
      async () => {
        setOfficers((prev) =>
          prev.map((o) =>
            o.id === id
              ? {
                  ...o,
                  initialPassword: newInitialPassword,
                  mustChangePassword: true,
                }
              : o
          )
        )
        const target = officers.find((o) => o.id === id)
        logAudit(
          'UPDATE',
          'PENGURUS',
          id,
          `Ketua mereset password awal untuk akun pengurus ${target?.fullName || id} (${target?.username}). Status wajib ganti kata sandi diaktifkan.`
        )

        const backendId = id.startsWith('OFF-') ? id.replace('OFF-', '') : id
        try {
          await officersApi.resetPassword(backendId)
          await refreshAppData()
        } catch (err) {
          console.warn('Backend reset officer password failed:', err)
        }
      },
      {
        title: 'Mereset Kata Sandi Pengurus',
        description: 'Menerbitkan sandi sementara dan mengaktifkan proteksi wajib ganti kata sandi...',
        icon: 'verify',
        successMessage: 'Kata sandi pengurus berhasil direset!',
      }
    )
  }

  const toggleOfficerStatus = async (id: string) => {
    return withActionLoading(
      async () => {
        const target = officers.find((o) => o.id === id)
        const nextStatus = target?.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
        setOfficers((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o))
        )
        logAudit(
          'UPDATE',
          'PENGURUS',
          id,
          `Ketua mengubah status aktif kepengurusan ${target?.fullName || id} menjadi ${nextStatus}.`
        )
      },
      {
        title: 'Mengubah Status Pengurus',
        description: 'Memperbarui status keaktifan akun pengurus...',
        icon: 'save',
        successMessage: 'Status keaktifan pengurus berhasil diubah!',
      }
    )
  }

  const deleteOfficer = async (id: string) => {
    return withActionLoading(
      async () => {
        const target = officers.find((o) => o.id === id)
        setOfficers((prev) => prev.filter((o) => o.id !== id))
        logAudit(
          'DELETE',
          'PENGURUS',
          id,
          `Ketua memberhentikan/menghapus akun pengurus: ${target?.fullName || id} (${target?.positionTitle}).`
        )
      },
      {
        title: 'Menonaktifkan Pengurus',
        description: 'Menghapus hak akses kepengurusan dari sistem...',
        icon: 'delete',
        successMessage: 'Akun kepengurusan berhasil dihapus.',
      }
    )
  }

  // Ringkasan Simpanan per Anggota
  const getMemberSavingsSummary = (memberId: string) => {
    const memberSavings = savings.filter((s) => s.memberId === memberId)
    const pokok = memberSavings
      .filter((s) => s.type === 'POKOK')
      .reduce((sum, s) => sum + s.amount, 0)
    const wajib = memberSavings
      .filter((s) => s.type === 'WAJIB')
      .reduce((sum, s) => sum + s.amount, 0)
    return {
      pokok,
      wajib,
      total: pokok + wajib,
    }
  }

  // Ringkasan Finansial Eksekutif Koperasi
  const getCooperativeFinancialOverview = () => {
    const totalSimpanan = savings.reduce((sum, s) => sum + s.amount, 0)
    const totalPiutang = loans
      .filter((l) => l.status === 'ACTIVE' || l.status === 'EXTENDED')
      .reduce((sum, l) => sum + l.remainingBalance, 0)

    const incomeCash = cashTransactions
      .filter((c) => c.type === 'INCOME')
      .reduce((sum, c) => sum + c.amount, 0)
    const expenseCash = cashTransactions
      .filter((c) => c.type === 'EXPENSE')
      .reduce((sum, c) => sum + c.amount, 0)
    const saldoKas = incomeCash - expenseCash

    const totalAset = saldoKas + totalPiutang

    const pendapatanAdmin = cashTransactions
      .filter((c) => c.category === 'BIAYA_ADMIN_PINJAMAN')
      .reduce((sum, c) => sum + c.amount, 0)

    const activeMembersCount = members.filter((m) => m.status === 'ACTIVE').length
    const activeLoansCount = loans.filter((l) => l.status === 'ACTIVE' || l.status === 'EXTENDED').length

    return {
      totalAset,
      totalSimpanan,
      totalPiutang,
      saldoKas,
      pendapatanAdmin,
      activeMembersCount,
      activeLoansCount,
    }
  }

  return (
    <AppContext.Provider
      value={{
        currentUser,
        switchRole,
        members,
        savings,
        loans,
        cashTransactions,
        auditLogs,
        registerNewMember,
        verifyMemberPhysical,
        paySimpananPokok,
        paySimpananPokokPartial,
        paySimpananPokokFull,
        depositSimpananWajib,
        submitSavingsDeposit,
        verifySavingsDeposit,
        recordOperationalExpense,
        submitLoanApplication,
        reviewLoan,
        approveLoan,
        verifyLoanByBendahara,
        approveLoanByKetua,
        disburseLoan,
        disburseLoanWithSource,
        payInstallment,
        extendLoan,
        addCashTransaction,
        installmentPayments,
        submitInstallmentPayment,
        verifyInstallmentPayment,
        inventoryItems,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        cmsContent,
        updateCmsContent,
        addExistingMemberManual,
        importLegacyData,
        importLegacyMembersWithSavings,
        officers,
        addOfficer,
        updateOfficer,
        resetOfficerPassword,
        toggleOfficerStatus,
        deleteOfficer,
        getMemberSavingsSummary,
        getCooperativeFinancialOverview,
        isBackendConnected,
        isAuthenticated,
        refreshAppData,
        refreshCmsContent,
        loginWithCredentials,
        logoutUser,
        updateUserProfile,
        changeUserPassword,
        showActionLoading,
        hideActionLoading,
        withActionLoading,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextType {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
