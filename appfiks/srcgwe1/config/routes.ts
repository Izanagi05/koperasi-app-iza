/**
 * Satu-satunya tempat mendefinisikan URL (pola React Router).
 * - Router memakai pola ini langsung: path: ROUTES.admin.simpanan.root
 * - Link memakai generatePath untuk route dinamis:
 *     generatePath(ROUTES.admin.keanggotaan.detail, { id: 12 })
 */
export const ROUTES = {
  home: "/",
  auth: {
    login: "/login",
    register: "/register",
    lupaPassword: "/lupa-password",
    resetPassword: "/reset-password",
  },
  calonAnggota: {
    dashboard: "/calon-anggota/dashboard",
    profil: "/calon-anggota/profil",
    statusPendaftaran: "/calon-anggota/status-pendaftaran",
    dokumen: "/calon-anggota/dokumen",
    simpananPokok: {
      root: "/calon-anggota/simpanan-pokok",
      bayar: "/calon-anggota/simpanan-pokok/bayar",
    },
    riwayatPembayaran: "/calon-anggota/riwayat-pembayaran",
    pinjaman: {
      pengajuan: "/calon-anggota/pinjaman/pengajuan",
    },
  },
  anggota: {
    dashboard: "/anggota/dashboard",
    profil: "/anggota/profil",
    simpanan: {
      root: "/anggota/simpanan",
      detail: "/anggota/simpanan/:id",
      transaksi: {
        root: "/anggota/simpanan/transaksi",
        baru: "/anggota/simpanan/transaksi/baru",
      },
    },
    pinjaman: {
      root: "/anggota/pinjaman",
      ajukan: "/anggota/pinjaman/ajukan",
      detail: "/anggota/pinjaman/:id",
      bayar: "/anggota/pinjaman/:id/bayar",
    },
    riwayatTransaksi: "/anggota/riwayat-transaksi",
    shu: {
      root: "/anggota/shu",
      riwayat: "/anggota/shu/riwayat",
    },
  },
  admin: {
    dashboard: {
      root: "/admin/dashboard",
      sekretaris: "/admin/dashboard/sekretaris",
      bendahara: "/admin/dashboard/bendahara",
      ketua: "/admin/dashboard/ketua",
      pengawas: "/admin/dashboard/pengawas",
    },
    keanggotaan: {
      root: "/admin/keanggotaan",
      calon: "/admin/keanggotaan/calon",
      anggotaAktif: "/admin/keanggotaan/anggota-aktif",
      verifikasi: "/admin/keanggotaan/verifikasi",
      detail: "/admin/keanggotaan/:id",
      dokumen: "/admin/keanggotaan/:id/dokumen",
      riwayatStatus: "/admin/keanggotaan/:id/riwayat-status",
    },
    simpanan: {
      root: "/admin/simpanan",
      jenis: "/admin/simpanan/jenis",
      aturan: "/admin/simpanan/aturan",
      rekening: {
        root: "/admin/simpanan/rekening",
        detail: "/admin/simpanan/rekening/:id",
      },
      transaksi: {
        root: "/admin/simpanan/transaksi",
        detail: "/admin/simpanan/transaksi/:id",
      },
    },
    pinjaman: {
      root: "/admin/pinjaman",
      jenis: "/admin/pinjaman/jenis",
      aturan: "/admin/pinjaman/aturan",
      pengajuan: "/admin/pinjaman/pengajuan",
      detail: "/admin/pinjaman/:id",
      persetujuan: "/admin/pinjaman/persetujuan",
      pencairan: "/admin/pinjaman/pencairan",
      angsuran: "/admin/pinjaman/angsuran",
      pembayaran: {
        root: "/admin/pinjaman/pembayaran",
        detail: "/admin/pinjaman/pembayaran/:id",
      },
      refinancing: "/admin/pinjaman/refinancing",
    },
    keuangan: {
      root: "/admin/keuangan",
      transaksi: {
        root: "/admin/keuangan/transaksi",
        baru: "/admin/keuangan/transaksi/baru",
        detail: "/admin/keuangan/transaksi/:id",
      },
      pemasukan: "/admin/keuangan/pemasukan",
      pengeluaran: {
        root: "/admin/keuangan/pengeluaran",
        baru: "/admin/keuangan/pengeluaran/baru",
      },
      kasBank: "/admin/keuangan/kas-bank",
      kategori: "/admin/keuangan/kategori",
    },
    persediaan: {
      root: "/admin/persediaan",
      kategori: "/admin/persediaan/kategori",
      barang: {
        root: "/admin/persediaan/barang",
        detail: "/admin/persediaan/barang/:id",
      },
      pembelian: {
        root: "/admin/persediaan/pembelian",
        baru: "/admin/persediaan/pembelian/baru",
        detail: "/admin/persediaan/pembelian/:id",
      },
      penjualan: {
        root: "/admin/persediaan/penjualan",
        baru: "/admin/persediaan/penjualan/baru",
        detail: "/admin/persediaan/penjualan/:id",
      },
      mutasi: "/admin/persediaan/mutasi",
      laporan: "/admin/persediaan/laporan",
    },
    inventarisKantor: {
      root: "/admin/inventaris-kantor",
      rincian: "/admin/inventaris-kantor/:id",
      penyusutan: "/admin/inventaris-kantor/penyusutan",
      laporan: "/admin/inventaris-kantor/laporan",
    },
    akuntansi: {
      root: "/admin/akuntansi",
      akun: "/admin/akuntansi/akun",
      periode: "/admin/akuntansi/periode",
      saldoAwal: "/admin/akuntansi/saldo-awal",
      jurnal: {
        root: "/admin/akuntansi/jurnal",
        detail: "/admin/akuntansi/jurnal/:id",
      },
      neracaSaldo: "/admin/akuntansi/neraca-saldo",
    },
    laporan: {
      root: "/admin/laporan",
      phu: "/admin/laporan/phu",
      neraca: "/admin/laporan/neraca",
      arusKas: "/admin/laporan/arus-kas",
    },
    shu: {
      root: "/admin/shu",
      periode: "/admin/shu/periode",
      skema: {
        root: "/admin/shu/skema",
        detail: "/admin/shu/skema/:id",
      },
      perhitungan: {
        root: "/admin/shu/perhitungan",
        detail: "/admin/shu/perhitungan/:id",
      },
      penerima: "/admin/shu/penerima",
      potongan: "/admin/shu/potongan",
      pembayaran: "/admin/shu/pembayaran",
    },
   
konten: {
  root: "/admin/konten",
  hero: "/admin/konten/hero",
  about: "/admin/konten/tentang",
  officers: "/admin/konten/pengurus",
  services: "/admin/konten/layanan",
  gallery: "/admin/konten/galeri",
  contact: "/admin/konten/kontak",
  faqs: "/admin/konten/faq",
  halaman: {
    root: "/admin/konten/halaman",
    detail: "/admin/konten/halaman/:slug",
  },
  media: "/admin/konten/media",
},

    pengguna: {
      root: "/admin/pengguna",
      detail: "/admin/pengguna/:id",
    },
    
    peran: "/admin/peran",
    hakAkses: "/admin/hak-akses",
    auditLog: "/admin/audit-log",
    pengaturan: "/admin/pengaturan",
  },
} as const;
