// Business Rules & Constants for Sistem Informasi Koperasi
// Source of truth: PRD.md & architecture.md

export const COOPERATIVE_RULES = {
  // Simpanan Pokok: Rp1.000.000 dibayarkan 1x saat aktivasi keanggotaan offline
  BASIC_SAVINGS: 1_000_000,

  // Simpanan Wajib: Rp5.000 per bulan
  MONTHLY_SAVINGS: 5_000,

  // Biaya Administrasi Pinjaman: Rp30.000 per periode 3 bulan
  LOAN_ADMIN_FEE: 30_000,

  // Periode Pinjaman default dalam hitungan bulan
  LOAN_PERIOD_MONTHS: 3,

  // Plafon Pinjaman Minimum & Maksimum yang diizinkan sistem
  MIN_LOAN_AMOUNT: 500_000,
  MAX_LOAN_AMOUNT: 50_000_000,

  // Nilai Tenor Pinjaman yang tersedia (dalam bulan)
  AVAILABLE_TENORS: [3, 6, 12, 18, 24] as const,

  // Simpanan Pokok Minimum untuk Akses Pinjaman (Aturan Baru Mitra: 50% dari SP = Rp500.000)
  MIN_INITIAL_SAVINGS_FOR_LOAN: 500_000,

  // Batas Maksimal Simulasi Pinjaman Mikro di Landing Page (Revisi Mitra: Maks Rp1.000.000)
  MAX_PUBLIC_SIMULATION_AMOUNT: 1_000_000,

  // PENTING: Sistem Koperasi TIDAK memiliki mekanisme denda / penalti keterlambatan.
  // Jika pinjaman belum lunas pada akhir periode 3 bulan, pinjaman diperpanjang ke
  // periode berikutnya dengan dikenakan Biaya Administrasi Periode Baru (Rp30.000).
  HAS_LATE_PENALTY: false,
} as const

export const formatRupiah = (amount: number): string => {
  return `Rp${(amount || 0).toLocaleString('id-ID')}`
}

export const COOPERATIVE_INFO = {
  NAME: 'Koperasi Konsumen Desa Peduli Buruh Migran Indramayu',
  SHORT_NAME: 'Koperasi Peduli Buruh Migran Indramayu',
  TAGLINE: 'Mewujudkan Pelayanan Optimal untuk Peningkatan Kesejahteraan Anggota Koperasi',
  ADDRESS: 'Perumahan Wijaya kusuma, Jalan Melati II Blok C1 Nomor 44, Karangampel - Indramayu',
  VILLAGE_LOCATION: 'Desa Juntinyuat, Kecamatan Juntinyuat, Kabupaten Indramayu',
  PHONE: '+62 813-2385-0043',
  EMAIL: 'Indramayu@migrantcare.net',
  OFFICE_HOURS: 'Senin – Jumat: 08:30 – 16:00 WIB | Sabtu: 08:30 – 12:00 WIB',
  ESTABLISHED_YEAR: 2023,
  ESTABLISHED_DATE: '17 Mei 2023',
  LEGAL_NUMBER: 'Akta Pendirian Nomor 29 tanggal 17 Mei 2023',
  VISION: 'Menjadi Koperasi yang dapat mewujudkan pelayanan yang optimal untuk peningkatan kesejahteraan Anggota Koperasi.',
  MISSION: [
    'Meningkatkan profesionalisme pengelola koperasi (pengurus, pengawas dan karyawan)',
    'Meningkatkan partisipasi aktif anggota sebagai pengguna jasa koperasi',
    'Meningkatkan pelayanan dan usaha koperasi',
    'Melakukan kerjasama usaha yang saling menguntungkan dalam rangka pengembangan koperasi',
  ],
} as const
