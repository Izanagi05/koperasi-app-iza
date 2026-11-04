/** Typed domain contracts based on the cooperative's SHU/inventory/financial report templates. */
export interface MemberShuRow {
  memberId: string
  memberNumber: string
  memberName: string
  simpananPokok: number
  simpananWajib: number
  jumlahSimpanan: number
  shuSimpanan: number
  sisaHutang: number
  jasaPinjaman: number
  shuJasaPinjaman: number
  shuPelatihan: number
  totalShu: number
}

export interface InventoryItem {
  id: string
  kodeBarang: string
  namaBarang: string
  tanggalPembelian: string
  jumlahBarang: number
  hargaSatuan: number
  jumlahHargaPembelian: number
  taksiranUmurTahun: number
  akumulasiPenyusutanTahunLalu: number
  penyusutanTahunBerjalan: number
  jumlahAkumulasiPenyusutan: number
  nilaiBuku: number
}

export interface InventoryMovement {
  id: string
  tanggal: string
  kodeBarang: string
  namaBarang: string
  kuantitas: number
  hargaSatuan: number
  jumlah: number
  jenis: 'MASUK' | 'KELUAR'
}

export interface ShuDistributionRow {
  kode: string
  namaKomponen: string
  proporsiPersen: number
  jumlah: number
}

export interface FinancialAmount {
  akun: string
  currentYear: number
  previousYear: number
}

export interface ProfitAndLossStatement {
  koperasi: string
  startDate: string
  endDate: string
  penjualan: number
  persediaanAwal: number
  pembelian: number
  barangSiapDijual: number
  persediaanAkhir: number
  hargaPokokPembelian: number
  pendapatanPenjualanBruto: number
  pendapatanJasaSimpanPinjam: number
  partisipasiNetoAnggota: number
  bebanUsaha: FinancialAmount[]
  jumlahBebanUsaha: number
  /** Pendapatan bunga bank & pendapatan lain (opsional, menambah pendapatan tambahan) */
  pendapatanLain?: number
  shuSebelumPajak: number
  pajakPenghasilan: number
  shuSetelahPajak: number
}

export interface BalanceSheet {
  koperasi: string
  asOfDate: string
  currentYear: FinancialAmount[]
  previousYear: FinancialAmount[]
  totalAssets: number
  totalLiabilities: number
  totalEquity: number
  totalLiabilitiesAndEquity: number
}

export interface CashFlowStatement {
  startDate: string
  endDate: string
  openingCash: number
  operating: FinancialAmount[]
  investing: FinancialAmount[]
  financing: FinancialAmount[]
  netOperating: number
  netInvesting: number
  netFinancing: number
  netChange: number
  closingCash: number
}
