// Business Rules & Constants for Sistem Informasi Koperasi
// Source of truth: PRD.md & architecture.md

export const COOPERATIVE_RULES = {
  // Simpanan Pokok: Setoran awal aktivasi Rp100.000, target penuh Rp1.000.000 (dapat disesuaikan via jenis simpanan di DB)
  BASIC_SAVINGS: 100_000,
  BASIC_SAVINGS_TARGET: 1_000_000,

  // Simpanan Wajib standar: Rp50.000 per bulan (dapat disesuaikan via jenis simpanan di DB)
  MONTHLY_SAVINGS: 50_000,

  // Biaya Administrasi Pinjaman: Rp30.000 per periode 3 bulan
  LOAN_ADMIN_FEE: 30_000,

  // Periode Pinjaman default dalam hitungan bulan
  LOAN_PERIOD_MONTHS: 3,

  // Plafon Pinjaman Minimum & Maksimum yang diizinkan sistem
  MIN_LOAN_AMOUNT: 500_000,
  MAX_LOAN_AMOUNT: 50_000_000,
  MAX_PUBLIC_SIMULATION_AMOUNT: 50_000_000,

  // Nilai Tenor Pinjaman yang tersedia (dalam bulan)
  AVAILABLE_TENORS: [3, 6, 12, 18, 24] as const,

  // PENTING: Sistem Koperasi TIDAK memiliki mekanisme denda / penalti keterlambatan.
  // Jika pinjaman belum lunas pada akhir periode 3 bulan, pinjaman diperpanjang ke
  // periode berikutnya dengan dikenakan Biaya Administrasi Periode Baru (Rp30.000).
  HAS_LATE_PENALTY: false,
} as const

export const COOPERATIVE_INFO = {
  NAME: 'Koperasi Simpan Pinjam Berkah Bersama',
  SHORT_NAME: 'KSP Berkah Bersama',
  TAGLINE: 'Bersama Membangun Kesejahteraan Anggota yang Berkelanjutan',
  ADDRESS: 'Jl. Koperasi Makmur No. 12, Jakarta Pusat, DKI Jakarta 10110',
  PHONE: '+62 (21) 555-0192',
  EMAIL: 'sekretariat@koperasi-berkah.id',
  OFFICE_HOURS: 'Senin – Jumat: 08:30 – 16:00 WIB | Sabtu: 08:30 – 12:00 WIB',
  ESTABLISHED_YEAR: 2018,
  LEGAL_NUMBER: 'AHU-0012938.AH.01.26.TAHUN.2018',
  VILLAGE_LOCATION: 'DKI Jakarta',
  VISION: 'Menjadi Koperasi yang dapat mewujudkan pelayanan yang optimal untuk peningkatan kesejahteraan Anggota Koperasi.',
} as const
