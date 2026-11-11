// AnggotaStatus import removed - not needed here
import { ROUTES } from "./routes";

export type NavItem = { label: string; to: string };

export const ADMIN_MENU: NavItem[] = [
  { label: "Dashboard", to: ROUTES.admin.dashboard.root },
  { label: "Keanggotaan", to: ROUTES.admin.keanggotaan.root },
  { label: "Simpanan", to: ROUTES.admin.simpanan.root },
  { label: "Pinjaman", to: ROUTES.admin.pinjaman.root },
  { label: "Keuangan", to: ROUTES.admin.keuangan.root },
  { label: "Persediaan", to: ROUTES.admin.persediaan.root },
  { label: "Inventaris Kantor", to: ROUTES.admin.inventarisKantor.root },
  { label: "Akuntansi", to: ROUTES.admin.akuntansi.root },
  { label: "Laporan", to: ROUTES.admin.laporan.root },
  { label: "SHU", to: ROUTES.admin.shu.root },
  { label: "Konten", to: ROUTES.admin.konten.root },
  { label: "Pengguna", to: ROUTES.admin.pengguna.root },
  { label: "Peran", to: ROUTES.admin.peran },
  { label: "Hak Akses", to: ROUTES.admin.hakAkses },
  { label: "Audit Log", to: ROUTES.admin.auditLog },
  { label: "Pengaturan", to: ROUTES.admin.pengaturan },
];

export const MEMBER_MENU: Record<'calon' | 'anggota', NavItem[]> = {
  calon: [
    { label: "Dashboard", to: ROUTES.calonAnggota.dashboard },
    { label: "Profil", to: ROUTES.calonAnggota.profil },
    { label: "Status Pendaftaran", to: ROUTES.calonAnggota.statusPendaftaran },
    { label: "Dokumen", to: ROUTES.calonAnggota.dokumen },
    { label: "Simpanan Pokok", to: ROUTES.calonAnggota.simpananPokok.root },
    { label: "Riwayat Pembayaran", to: ROUTES.calonAnggota.riwayatPembayaran },
  ],
  anggota: [
    { label: "Dashboard", to: ROUTES.anggota.dashboard },
    { label: "Profil", to: ROUTES.anggota.profil },
    { label: "Simpanan", to: ROUTES.anggota.simpanan.root },
    { label: "Pinjaman", to: ROUTES.anggota.pinjaman.root },
    { label: "Riwayat Transaksi", to: ROUTES.anggota.riwayatTransaksi },
    { label: "SHU", to: ROUTES.anggota.shu.root },
  ],
};

/** Sub-menu per bagian admin (ditampilkan sebagai tab di atas halaman, lihat SectionNav). */
export const SECTION_NAV: Array<{ prefix: string; items: NavItem[] }> = [
  {
    prefix: "/admin/keanggotaan",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.keanggotaan.root },
      { label: "Calon", to: ROUTES.admin.keanggotaan.calon },
      { label: "Anggota Aktif", to: ROUTES.admin.keanggotaan.anggotaAktif },
      { label: "Verifikasi", to: ROUTES.admin.keanggotaan.verifikasi },
    ],
  },
  {
    prefix: "/admin/simpanan",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.simpanan.root },
      { label: "Rekening", to: ROUTES.admin.simpanan.rekening.root },
      { label: "Transaksi", to: ROUTES.admin.simpanan.transaksi.root },
      { label: "Jenis", to: ROUTES.admin.simpanan.jenis },
      { label: "Aturan", to: ROUTES.admin.simpanan.aturan },
    ],
  },
  {
    prefix: "/admin/pinjaman",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.pinjaman.root },
      { label: "Pengajuan", to: ROUTES.admin.pinjaman.pengajuan },
      { label: "Persetujuan", to: ROUTES.admin.pinjaman.persetujuan },
      { label: "Pencairan", to: ROUTES.admin.pinjaman.pencairan },
      { label: "Angsuran", to: ROUTES.admin.pinjaman.angsuran },
      { label: "Pembayaran", to: ROUTES.admin.pinjaman.pembayaran.root },
      { label: "Perpanjangan", to: ROUTES.admin.pinjaman.refinancing },
      { label: "Jenis", to: ROUTES.admin.pinjaman.jenis },
      { label: "Aturan", to: ROUTES.admin.pinjaman.aturan },
    ],
  },
  {
    prefix: "/admin/keuangan",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.keuangan.root },
      { label: "Transaksi", to: ROUTES.admin.keuangan.transaksi.root },
      { label: "Pemasukan", to: ROUTES.admin.keuangan.pemasukan },
      { label: "Pengeluaran", to: ROUTES.admin.keuangan.pengeluaran.root },
      { label: "Kas & Bank", to: ROUTES.admin.keuangan.kasBank },
      { label: "Kategori", to: ROUTES.admin.keuangan.kategori },
    ],
  },
  {
    prefix: "/admin/persediaan",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.persediaan.root },
      { label: "Barang", to: ROUTES.admin.persediaan.barang.root },
      { label: "Kategori", to: ROUTES.admin.persediaan.kategori },
      { label: "Pembelian", to: ROUTES.admin.persediaan.pembelian.root },
      { label: "Penjualan", to: ROUTES.admin.persediaan.penjualan.root },
      { label: "Mutasi", to: ROUTES.admin.persediaan.mutasi },
      { label: "Rekap", to: ROUTES.admin.persediaan.laporan },
    ],
  },
  {
    prefix: "/admin/inventaris-kantor",
    items: [
      { label: "Daftar", to: ROUTES.admin.inventarisKantor.root },
      { label: "Penyusutan", to: ROUTES.admin.inventarisKantor.penyusutan },
      { label: "Laporan", to: ROUTES.admin.inventarisKantor.laporan },
    ],
  },
  {
    prefix: "/admin/akuntansi",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.akuntansi.root },
      { label: "Akun", to: ROUTES.admin.akuntansi.akun },
      { label: "Periode", to: ROUTES.admin.akuntansi.periode },
      { label: "Saldo Awal", to: ROUTES.admin.akuntansi.saldoAwal },
      { label: "Jurnal", to: ROUTES.admin.akuntansi.jurnal.root },
      { label: "Neraca Saldo", to: ROUTES.admin.akuntansi.neracaSaldo },
    ],
  },
  {
    prefix: "/admin/laporan",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.laporan.root },
      { label: "PHU", to: ROUTES.admin.laporan.phu },
      { label: "Neraca", to: ROUTES.admin.laporan.neraca },
      { label: "Arus Kas", to: ROUTES.admin.laporan.arusKas },
    ],
  },
  {
    prefix: "/admin/shu",
    items: [
      { label: "Ringkasan", to: ROUTES.admin.shu.root },
      { label: "Periode", to: ROUTES.admin.shu.periode },
      { label: "Skema", to: ROUTES.admin.shu.skema.root },
      { label: "Perhitungan", to: ROUTES.admin.shu.perhitungan.root },
      { label: "Penerima", to: ROUTES.admin.shu.penerima },
      { label: "Potongan", to: ROUTES.admin.shu.potongan },
      { label: "Pembayaran", to: ROUTES.admin.shu.pembayaran },
    ],
  },
  
{
  prefix: "/admin/konten",
  items: [
    { label: "Branding", to: ROUTES.admin.konten.root },
    { label: "Hero", to: ROUTES.admin.konten.hero },
    { label: "Tentang & Misi", to: ROUTES.admin.konten.about },
    { label: "Pengurus", to: ROUTES.admin.konten.officers },
    { label: "Layanan", to: ROUTES.admin.konten.services },
    { label: "Galeri", to: ROUTES.admin.konten.gallery },
    { label: "Kontak", to: ROUTES.admin.konten.contact },
    { label: "FAQ", to: ROUTES.admin.konten.faqs },
  ],
},

];
