<?php

namespace App\Services;

use App\Models\Akuntansi\AkunAkuntansi;
use App\Models\Akuntansi\JurnalUmum;
use App\Models\Akuntansi\PeriodeAkuntansi;
use App\Models\Aset\InventarisAset;
use App\Models\Aset\PenyusutanAset;
use App\Models\Keanggotaan\Anggota;
use App\Models\Keuangan\AkunKasBank;
use App\Models\Keuangan\KategoriTransaksiKeuangan;
use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\Pinjaman\PembayaranPinjaman;
use App\Models\Pinjaman\PencairanPinjaman;
use App\Models\Pinjaman\Pinjaman;
use App\Models\Shu\DetailHasilShu;
use App\Models\Shu\HasilAlokasiShu;
use App\Models\Shu\HasilShuPenerima;
use App\Models\Shu\KomponenSkemaShu;
use App\Models\Shu\PembayaranShu;
use App\Models\Shu\PeriodeShu;
use App\Models\Shu\SkemaShu;
use App\Models\Simpanan\Simpanan;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\Sistem\PengaturanSistem;
use App\Models\UnitUsaha\Barang;
use App\Models\UnitUsaha\PembelianBarang;
use App\Models\UnitUsaha\PenjualanBarang;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class KeuanganService
{
    /**
     * Dapatkan Akun Kas atau Bank default berdasarkan metode pembayaran.
     */
    public static function getDefaultAkunKasBank(?string $metode = 'tunai', string $arah = 'masuk'): ?AkunKasBank
    {
        $metodeLower = strtolower($metode ?? 'tunai');
        $isBank = str_contains($metodeLower, 'bank') || 
                  str_contains($metodeLower, 'transfer') || 
                  str_contains($metodeLower, 'qris') || 
                  str_contains($metodeLower, 'bri') || 
                  str_contains($metodeLower, 'mandiri') ||
                  str_contains($metodeLower, 'bca');

        if ($isBank) {
            $bank = AkunKasBank::where('aktif', true)->where('jenis', 'bank')->first();
            if ($bank) return $bank;
        }

        $kas = AkunKasBank::where('aktif', true)->where('jenis', 'kas')->first();
        if ($kas) return $kas;

        return AkunKasBank::where('aktif', true)->first();
    }

    /**
     * Cari ID kategori transaksi keuangan berdasarkan kode string.
     */
    public static function getKategoriByKode(string $kode): ?KategoriTransaksiKeuangan
    {
        return KategoriTransaksiKeuangan::where('kode', $kode)->first();
    }

    /**
     * Dapatkan saldo aktual untuk sebuah akun kas/bank.
     */
    public static function getSaldoAkunKasBank(int $idAkunKasBank): float
    {
        $akun = AkunKasBank::find($idAkunKasBank);
        if (!$akun) {
            return 0.0;
        }

        $saldoAwal = (float) $akun->saldo_awal;
        $masuk = (float) TransaksiKeuangan::where('id_akun_kas_tujuan', $akun->id_akun_kas_bank)
            ->whereIn('status', ['dibukukan', 'terverifikasi'])
            ->sum('nominal');
        $keluar = (float) TransaksiKeuangan::where('id_akun_kas_asal', $akun->id_akun_kas_bank)
            ->whereIn('status', ['dibukukan', 'terverifikasi'])
            ->sum('nominal');

        return $saldoAwal + $masuk - $keluar;
    }

    /**
     * Periksa apakah saldo akun kas/bank mencukupi untuk pengeluaran.
     */
    public static function cekKecukupanSaldoKas(int $idAkunKasBank, float $nominalKeluar): bool
    {
        return self::getSaldoAkunKasBank($idAkunKasBank) >= $nominalKeluar;
    }

    /**
     * Catat Transaksi Keuangan umum secara terpadu.
     */
    public static function catatTransaksiKeuangan(array $data): TransaksiKeuangan
    {
        $kategori = null;
        if (!empty($data['id_kategori_transaksi'])) {
            $kategori = KategoriTransaksiKeuangan::find($data['id_kategori_transaksi']);
        } elseif (!empty($data['kode_kategori'])) {
            $kategori = self::getKategoriByKode($data['kode_kategori']);
            if ($kategori) {
                $data['id_kategori_transaksi'] = $kategori->id_kategori_transaksi;
            }
        }

        $arah = $kategori ? strtolower($kategori->arah_transaksi) : 'masuk';

        // Tentukan akun kas asal / tujuan jika belum diset
        if (empty($data['id_akun_kas_asal']) && empty($data['id_akun_kas_tujuan'])) {
            $akunDefault = self::getDefaultAkunKasBank($data['metode_pembayaran'] ?? 'tunai', $arah);
            if ($akunDefault) {
                if ($arah === 'masuk') {
                    $data['id_akun_kas_tujuan'] = $akunDefault->id_akun_kas_bank;
                } else {
                    $data['id_akun_kas_asal'] = $akunDefault->id_akun_kas_bank;
                }
            }
        }

        if (empty($data['nomor_transaksi'])) {
            $referensiModul = strtolower((string) ($data['referensi_modul'] ?? ''));
            $prefix = match ($referensiModul) {
                'simpanan' => ($arah === 'keluar' ? 'TRX-SIMP-OUT' : 'TRX-SIMP-IN'),
                'pinjaman' => ($arah === 'keluar' ? 'TRX-PINJ-OUT' : 'TRX-ANGS-IN'),
                'unit_usaha' => ($arah === 'keluar' ? 'TRX-BELI-OUT' : 'TRX-JUAL-IN'),
                'shu' => 'TRX-SHU-OUT',
                default => ($arah === 'masuk' ? 'TRX-IN' : ($arah === 'keluar' ? 'TRX-OUT' : 'TRX-MUT')),
            };
            $refId = !empty($data['referensi_id']) ? (int) $data['referensi_id'] : null;
            $data['nomor_transaksi'] = NomorUnikService::generateNomorTransaksiKeuangan($prefix, $refId);
        }

        if (empty($data['tanggal_transaksi'])) {
            $data['tanggal_transaksi'] = now()->toDateString();
        }

        if (empty($data['status'])) {
            $data['status'] = 'dibukukan';
        }

        try {
            $trx = TransaksiKeuangan::create($data);
        } catch (\Illuminate\Database\QueryException $e) {
            // Jika terjadi 23505 (unique violation pada sequence primary key), selaraskan sequence PG lalu coba lagi sekali
            if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'transaksi_keuangan_pkey')) {
                NomorUnikService::syncSequence('transaksi_keuangan', 'id_transaksi_keuangan');
                $trx = TransaksiKeuangan::create($data);
            } else {
                throw $e;
            }
        }

        // Hubungkan L2 (TransaksiKeuangan) -> L3 (JurnalUmum) secara otomatis jika status dibukukan/terverifikasi
        if (in_array(strtolower((string) $trx->status), ['dibukukan', 'terverifikasi'], true)) {
            self::generateAutoJournalForKeuangan($trx, $kategori);
        }

        return $trx;
    }

    /**
     * Membuat Jurnal Umum (L3) otomatis 1-to-1 untuk TransaksiKeuangan (L2) jika terdapat PeriodeAkuntansi OPEN.
     */
    public static function generateAutoJournalForKeuangan(TransaksiKeuangan $trx, ?KategoriTransaksiKeuangan $kategori = null): ?JurnalUmum
    {
        if (JurnalUmum::where('id_transaksi_keuangan', $trx->id_transaksi_keuangan)->exists()) {
            return null;
        }

        $nominal = (float) $trx->nominal;
        if ($nominal <= 0) {
            return null;
        }

        $tgl = $trx->tanggal_transaksi ? Carbon::parse($trx->tanggal_transaksi)->toDateString() : now()->toDateString();
        $periode = PeriodeAkuntansi::where('status', 'OPEN')
            ->whereDate('tanggal_mulai', '<=', $tgl)
            ->whereDate('tanggal_selesai', '>=', $tgl)
            ->first();

        if (!$periode) {
            return null;
        }

        $kategori = $kategori ?? ($trx->id_kategori_transaksi ? KategoriTransaksiKeuangan::find($trx->id_kategori_transaksi) : null);
        $kodeKat = strtoupper((string) ($kategori?->kode ?? ''));
        $arah = strtolower((string) ($kategori?->arah_transaksi ?? 'masuk'));

        // Tentukan akun kas/bank (1101 Kas Tunai atau 1102 Bank)
        $idAkunKasBank = $arah === 'masuk' ? $trx->id_akun_kas_tujuan : $trx->id_akun_kas_asal;
        $akunKasModel = $idAkunKasBank ? AkunKasBank::find($idAkunKasBank) : null;
        $kodeKasCoa = ($akunKasModel && strtolower((string) $akunKasModel->jenis) === 'bank') ? '1102' : '1101';

        $kodeLawan = match ($kodeKat) {
            'SIMPANAN_POKOK' => '3101',
            'SIMPANAN_WAJIB' => '3102',
            'SIMPANAN_SUKARELA', 'PENARIKAN_SIMPANAN' => '2103',
            'PENCAIRAN_PINJAMAN', 'PEMBAYARAN_ANGSURAN' => '1201',
            'PEMBELIAN_BARANG' => '1301',
            'PENJUALAN_BARANG' => '4101',
            'PEMBAYARAN_SHU' => '2101',
            default => ($arah === 'masuk' ? '4202' : '6101'),
        };

        $coaKas = AkunAkuntansi::where('kode', $kodeKasCoa)->first();
        $coaLawan = AkunAkuntansi::where('kode', $kodeLawan)->first();
        if (!$coaKas || !$coaLawan) {
            return null;
        }

        $actorId = (int) ($trx->dicatat_oleh ?: 1);
        $debitId = $arah === 'masuk' ? $coaKas->id : $coaLawan->id;
        $kreditId = $arah === 'masuk' ? $coaLawan->id : $coaKas->id;

        try {
            $jurnal = JurnalUmum::create([
                'nomor' => 'JRN-AUTO-' . $trx->id_transaksi_keuangan . '-' . strtoupper(Str::random(4)),
                'id_periode_akuntansi' => $periode->id,
                'tanggal' => $tgl,
                'jenis' => 'TRANSACTION',
                'keterangan' => $trx->deskripsi ?: ('Jurnal otomatis ' . $trx->nomor_transaksi),
                'id_transaksi_keuangan' => $trx->id_transaksi_keuangan,
                'status' => 'POSTED',
                'dibuat_oleh' => $actorId,
                'diposting_oleh' => $actorId,
                'diposting_pada' => now(),
            ]);

            $jurnal->detail()->createMany([
                [
                    'id_akun_akuntansi' => $debitId,
                    'keterangan' => $trx->deskripsi,
                    'debit' => $nominal,
                    'kredit' => 0,
                ],
                [
                    'id_akun_akuntansi' => $kreditId,
                    'keterangan' => $trx->deskripsi,
                    'debit' => 0,
                    'kredit' => $nominal,
                ],
            ]);

            return $jurnal;
        } catch (Throwable $e) {
            NomorUnikService::syncSequence('jurnal_umum', 'id');
            NomorUnikService::syncSequence('detail_jurnal_umum', 'id');
            return null;
        }
    }

    /**
     * Otomatis catat Transaksi Keuangan dari Transaksi Simpanan (Setoran / Penarikan).
     */
    public static function recordSimpanan(TransaksiSimpanan $trx, ?int $userId = null, ?int $idAkunKasBank = null): ?TransaksiKeuangan
    {
        if ($trx->id_transaksi_keuangan) {
            return TransaksiKeuangan::find($trx->id_transaksi_keuangan);
        }

        $trx->loadMissing(['simpanan.jenisSimpanan', 'anggota']);

        $isTarik = strtolower($trx->jenis_transaksi ?? 'setor') === 'tarik';
        $tipeKode = 'WAJIB';
        $namaJenis = 'Simpanan Wajib';

        if ($trx->simpanan && $trx->simpanan->jenisSimpanan) {
            $tipeKode = strtoupper(trim($trx->simpanan->jenisSimpanan->kode ?? 'WAJIB'));
            $namaJenis = trim($trx->simpanan->jenisSimpanan->nama ?? ('Simpanan ' . $tipeKode));
        }

        if ($isTarik) {
            $kodeKategori = 'PENARIKAN_SIMPANAN';
            $kategori = self::getKategoriByKode($kodeKategori);
            if (!$kategori) {
                $kategori = KategoriTransaksiKeuangan::firstOrCreate(
                    ['kode' => 'PENARIKAN_SIMPANAN'],
                    [
                        'nama' => 'Penarikan Simpanan Anggota',
                        'arah_transaksi' => 'keluar',
                        'kelompok_laporan' => 'NERACA',
                        'perlu_verifikasi' => false,
                        'status_aktif' => true,
                        'deskripsi' => 'Pengeluaran kas atau bank untuk penarikan simpanan anggota.',
                    ]
                );
            }
        } else {
            $kodeKategori = match ($tipeKode) {
                'POKOK' => 'SIMPANAN_POKOK',
                'WAJIB' => 'SIMPANAN_WAJIB',
                'SUKARELA' => 'SIMPANAN_SUKARELA',
                default => 'SIMPANAN_' . preg_replace('/[^A-Z0-9_]/', '_', $tipeKode),
            };

            $kategori = self::getKategoriByKode($kodeKategori);
            if (!$kategori) {
                $kategori = KategoriTransaksiKeuangan::firstOrCreate(
                    ['kode' => $kodeKategori],
                    [
                        'nama' => $namaJenis,
                        'arah_transaksi' => 'masuk',
                        'kelompok_laporan' => 'NERACA',
                        'perlu_verifikasi' => false,
                        'status_aktif' => true,
                        'deskripsi' => 'Penerimaan ' . strtolower($namaJenis) . ' anggota.',
                    ]
                );
            }
        }

        $nomorAnggota = $trx->anggota->nomor_anggota ?? $trx->anggota->nomor_register ?? 'Anggota';
        $namaAnggota = $trx->anggota->nama_lengkap ?? '';
        $jenisStr = $isTarik ? 'Penarikan' : 'Setoran';
        $deskripsi = sprintf('%s %s (%s - %s)', $jenisStr, $namaJenis, $nomorAnggota, $namaAnggota);

        $catatUser = $userId ?? $trx->dicatat_oleh ?? 1;

        $payloadKeuangan = [
            'id_kategori_transaksi' => $kategori->id_kategori_transaksi,
            'nominal' => $trx->nominal,
            'tanggal_transaksi' => $trx->tanggal_pembayaran ?? now()->toDateString(),
            'metode_pembayaran' => $trx->metode_pembayaran ?? 'tunai',
            'referensi_modul' => 'simpanan',
            'referensi_id' => $trx->id_transaksi_simpanan,
            'deskripsi' => $deskripsi,
            'status' => 'dibukukan',
            'dicatat_oleh' => $catatUser,
            'diverifikasi_oleh' => $catatUser,
            'diverifikasi_pada' => now(),
        ];

        if ($idAkunKasBank && $idAkunKasBank > 0) {
            if ($isTarik) {
                $payloadKeuangan['id_akun_kas_asal'] = $idAkunKasBank;
            } else {
                $payloadKeuangan['id_akun_kas_tujuan'] = $idAkunKasBank;
            }
        }

        $keuangan = self::catatTransaksiKeuangan($payloadKeuangan);

        $trx->update(['id_transaksi_keuangan' => $keuangan->id_transaksi_keuangan]);

        return $keuangan;
    }

    /**
     * Otomatis catat Transaksi Keuangan dari Pencairan Pinjaman (Uang Kas Keluar).
     */
    public static function recordPencairanPinjaman(PencairanPinjaman $pencairan, ?int $userId = null): ?TransaksiKeuangan
    {
        if ($pencairan->id_transaksi_keuangan) {
            return TransaksiKeuangan::find($pencairan->id_transaksi_keuangan);
        }

        $kategori = self::getKategoriByKode('PENCAIRAN_PINJAMAN');
        if (!$kategori) {
            $kategori = KategoriTransaksiKeuangan::where('arah_transaksi', 'keluar')->first();
        }

        $pinjaman = $pencairan->pinjaman;
        $nomorPengajuan = $pinjaman->nomor_pengajuan ?? ('PINJ-' . $pencairan->id_pinjaman);
        $namaAnggota = $pinjaman && $pinjaman->anggota ? $pinjaman->anggota->nama_lengkap : '';
        $deskripsi = sprintf('Pencairan Pokok Pinjaman %s (%s)', $nomorPengajuan, $namaAnggota);

        $catatUser = $userId ?? $pencairan->diproses_oleh ?? 1;

        $keuangan = self::catatTransaksiKeuangan([
            'id_kategori_transaksi' => $kategori ? $kategori->id_kategori_transaksi : 4,
            'nominal' => $pencairan->nominal,
            'tanggal_transaksi' => $pencairan->tanggal_pencairan ?? now()->toDateString(),
            'metode_pembayaran' => $pencairan->metode_pembayaran ?? 'tunai',
            'referensi_modul' => 'pinjaman',
            'referensi_id' => $pencairan->id_pencairan,
            'deskripsi' => $deskripsi,
            'status' => 'dibukukan',
            'dicatat_oleh' => $catatUser,
            'diverifikasi_oleh' => $catatUser,
            'diverifikasi_pada' => now(),
        ]);

        $pencairan->update(['id_transaksi_keuangan' => $keuangan->id_transaksi_keuangan]);

        return $keuangan;
    }

    /**
     * Otomatis catat Transaksi Keuangan dari Pembayaran Pinjaman / Angsuran (Uang Kas Masuk).
     */
    public static function recordPembayaranPinjaman(PembayaranPinjaman $pembayaran, ?int $userId = null): ?TransaksiKeuangan
    {
        if ($pembayaran->id_transaksi_keuangan) {
            return TransaksiKeuangan::find($pembayaran->id_transaksi_keuangan);
        }

        $kategori = self::getKategoriByKode('PEMBAYARAN_ANGSURAN');
        if (!$kategori) {
            $kategori = KategoriTransaksiKeuangan::where('arah_transaksi', 'masuk')->first();
        }

        $pinjaman = $pembayaran->pinjaman;
        $nomorKwitansi = $pembayaran->nomor_kwitansi ?? ('KW-' . $pembayaran->id_pembayaran_pinjaman);
        $namaAnggota = $pinjaman && $pinjaman->anggota ? $pinjaman->anggota->nama_lengkap : '';
        $deskripsi = sprintf('Pembayaran Angsuran Pinjaman %s (%s) Kwitansi: %s', $pinjaman->nomor_pengajuan ?? '', $namaAnggota, $nomorKwitansi);

        $catatUser = $userId ?? $pembayaran->dicatat_oleh ?? 1;

        $keuangan = self::catatTransaksiKeuangan([
            'id_kategori_transaksi' => $kategori ? $kategori->id_kategori_transaksi : 5,
            'nominal' => $pembayaran->nominal,
            'tanggal_transaksi' => $pembayaran->tanggal_pembayaran ?? now()->toDateString(),
            'metode_pembayaran' => $pembayaran->metode_pembayaran ?? 'tunai',
            'referensi_modul' => 'pinjaman',
            'referensi_id' => $pembayaran->id_pembayaran_pinjaman,
            'deskripsi' => $deskripsi,
            'status' => 'dibukukan',
            'dicatat_oleh' => $catatUser,
            'diverifikasi_oleh' => $pembayaran->diverifikasi_oleh ?? $catatUser,
            'diverifikasi_pada' => now(),
        ]);

        $pembayaran->update(['id_transaksi_keuangan' => $keuangan->id_transaksi_keuangan]);

        return $keuangan;
    }

    /**
     * Otomatis catat Transaksi Keuangan dari Pembelian Barang Dagangan (Uang Kas Keluar).
     */
    public static function recordPembelianBarang(PembelianBarang $pembelian, ?int $userId = null, ?int $idAkunKasBank = null): ?TransaksiKeuangan
    {
        if ($pembelian->id_transaksi_keuangan) {
            return TransaksiKeuangan::find($pembelian->id_transaksi_keuangan);
        }

        $kategori = self::getKategoriByKode('PEMBELIAN_BARANG');
        if (!$kategori) {
            $kategori = KategoriTransaksiKeuangan::where('arah_transaksi', 'keluar')->first();
        }

        $deskripsi = sprintf('Pembelian Barang Dagang %s - Pemasok: %s', $pembelian->nomor_pembelian, $pembelian->nama_pemasok ?? 'Umum');
        $catatUser = $userId ?? $pembelian->dicatat_oleh ?? 1;

        $payload = [
            'id_kategori_transaksi' => $kategori ? $kategori->id_kategori_transaksi : 9,
            'nominal' => $pembelian->total_pembelian,
            'tanggal_transaksi' => $pembelian->tanggal_pembelian ?? now()->toDateString(),
            'metode_pembayaran' => 'tunai',
            'referensi_modul' => 'unit_usaha',
            'referensi_id' => $pembelian->id_pembelian_barang,
            'deskripsi' => $deskripsi,
            'status' => 'dibukukan',
            'dicatat_oleh' => $catatUser,
            'diverifikasi_oleh' => $catatUser,
            'diverifikasi_pada' => now(),
        ];
        if ($idAkunKasBank && $idAkunKasBank > 0) {
            $payload['id_akun_kas_asal'] = $idAkunKasBank;
        }

        $keuangan = self::catatTransaksiKeuangan($payload);

        $pembelian->update(['id_transaksi_keuangan' => $keuangan->id_transaksi_keuangan]);

        return $keuangan;
    }

    /**
     * Otomatis catat Transaksi Keuangan dari Penjualan Barang Dagangan (Uang Kas Masuk).
     */
    public static function recordPenjualanBarang(PenjualanBarang $penjualan, ?int $userId = null, ?int $idAkunKasBank = null): ?TransaksiKeuangan
    {
        if ($penjualan->id_transaksi_keuangan) {
            return TransaksiKeuangan::find($penjualan->id_transaksi_keuangan);
        }

        $kategori = self::getKategoriByKode('PENJUALAN_BARANG');
        if (!$kategori) {
            $kategori = KategoriTransaksiKeuangan::where('arah_transaksi', 'masuk')->first();
        }

        $namaPembeli = $penjualan->nama_pembeli ?? ($penjualan->anggota ? $penjualan->anggota->nama_lengkap : 'Umum');
        $deskripsi = sprintf('Penjualan Barang Toko %s - Pembeli: %s', $penjualan->nomor_penjualan, $namaPembeli);
        $catatUser = $userId ?? $penjualan->dicatat_oleh ?? 1;

        $payload = [
            'id_kategori_transaksi' => $kategori ? $kategori->id_kategori_transaksi : 8,
            'nominal' => $penjualan->total_penjualan,
            'tanggal_transaksi' => $penjualan->tanggal_penjualan ?? now()->toDateString(),
            'metode_pembayaran' => 'tunai',
            'referensi_modul' => 'unit_usaha',
            'referensi_id' => $penjualan->id_penjualan_barang,
            'deskripsi' => $deskripsi,
            'status' => 'dibukukan',
            'dicatat_oleh' => $catatUser,
            'diverifikasi_oleh' => $catatUser,
            'diverifikasi_pada' => now(),
        ];
        if ($idAkunKasBank && $idAkunKasBank > 0) {
            $payload['id_akun_kas_tujuan'] = $idAkunKasBank;
        }

        $keuangan = self::catatTransaksiKeuangan($payload);

        $penjualan->update(['id_transaksi_keuangan' => $keuangan->id_transaksi_keuangan]);

        return $keuangan;
    }

    /**
     * Otomatis catat Transaksi Keuangan dari Pembayaran SHU (Uang Kas Keluar).
     */
    public static function recordPembayaranShu(PembayaranShu $pembayaranShu, ?int $userId = null, ?int $idAkunKasBank = null): ?TransaksiKeuangan
    {
        if ($pembayaranShu->id_transaksi_keuangan) {
            return TransaksiKeuangan::find($pembayaranShu->id_transaksi_keuangan);
        }

        $kategori = self::getKategoriByKode('PEMBAYARAN_SHU');
        if (!$kategori) {
            $kategori = KategoriTransaksiKeuangan::where('arah_transaksi', 'keluar')->first();
        }

        $hasilShu = $pembayaranShu->hasilShu;
        $namaPenerima = $hasilShu->nama_penerima_snapshot ?? 'Penerima SHU';
        $deskripsi = sprintf('Pembayaran SHU kepada %s (Ref: %s)', $namaPenerima, $pembayaranShu->nomor_referensi ?? '-');
        $catatUser = $userId ?? $pembayaranShu->dicatat_oleh ?? 1;

        $payload = [
            'id_kategori_transaksi' => $kategori ? $kategori->id_kategori_transaksi : 13,
            'nominal' => $pembayaranShu->nominal_pembayaran,
            'tanggal_transaksi' => $pembayaranShu->tanggal_pembayaran ?? now()->toDateString(),
            'metode_pembayaran' => $pembayaranShu->metode_pembayaran ?? 'transfer',
            'referensi_modul' => 'shu',
            'referensi_id' => $pembayaranShu->id_pembayaran_shu,
            'deskripsi' => $deskripsi,
            'status' => 'dibukukan',
            'dicatat_oleh' => $catatUser,
            'diverifikasi_oleh' => $pembayaranShu->diverifikasi_oleh ?? $catatUser,
            'diverifikasi_pada' => now(),
        ];
        if ($idAkunKasBank && $idAkunKasBank > 0) {
            $payload['id_akun_kas_asal'] = $idAkunKasBank;
        }

        $keuangan = self::catatTransaksiKeuangan($payload);

        $pembayaranShu->update(['id_transaksi_keuangan' => $keuangan->id_transaksi_keuangan]);

        return $keuangan;
    }

    /**
     * Ringkasan Keuangan Komprehensif (Overview).
     */
    public static function getRingkasanKeuangan(): array
    {
        // 1. Saldo Kas & Bank Aktual
        $akunList = AkunKasBank::where('aktif', true)->get();
        $totalKas = 0;
        $detailAkun = [];

        foreach ($akunList as $akun) {
            $saldoAwal = (float) $akun->saldo_awal;
            $masuk = (float) TransaksiKeuangan::where('id_akun_kas_tujuan', $akun->id_akun_kas_bank)
                ->whereIn('status', ['dibukukan', 'terverifikasi'])
                ->sum('nominal');
            $keluar = (float) TransaksiKeuangan::where('id_akun_kas_asal', $akun->id_akun_kas_bank)
                ->whereIn('status', ['dibukukan', 'terverifikasi'])
                ->sum('nominal');

            $saldoAkhir = $saldoAwal + $masuk - $keluar;
            $totalKas += $saldoAkhir;

            $detailAkun[] = [
                'id_akun_kas_bank' => $akun->id_akun_kas_bank,
                'kode' => $akun->kode,
                'nama' => $akun->nama,
                'jenis' => $akun->jenis,
                'saldo_awal' => $saldoAwal,
                'total_masuk' => $masuk,
                'total_keluar' => $keluar,
                'saldo_akhir' => $saldoAkhir,
            ];
        }

        // 2. Total Simpanan Anggota
        $simpananMasuk = (float) TransaksiSimpanan::where('status', 'diterima')
            ->where('jenis_transaksi', 'setor')
            ->sum('nominal');
        $simpananKeluar = (float) TransaksiSimpanan::where('status', 'diterima')
            ->where('jenis_transaksi', 'tarik')
            ->sum('nominal');
        $totalSimpanan = max(0, $simpananMasuk - $simpananKeluar);

        // 3. Total Piutang Pinjaman Anggota
        $totalPiutang = (float) Pinjaman::whereIn('status', ['aktif', 'disetujui'])
            ->sum('sisa_pinjaman');

        // 4. Pendapatan Jasa & Administrasi
        $idKatJasa = KategoriTransaksiKeuangan::where('kode', 'JASA_PINJAMAN')->value('id_kategori_transaksi');
        $idKatAdmin = KategoriTransaksiKeuangan::where('kode', 'ADMIN_PINJAMAN')->value('id_kategori_transaksi');
        $pendapatanAdmin = (float) TransaksiKeuangan::whereIn('id_kategori_transaksi', array_filter([$idKatJasa, $idKatAdmin]))
            ->whereIn('status', ['dibukukan', 'terverifikasi'])
            ->sum('nominal');

        // 5. Total Nilai Buku Aset Tetap
        $totalNilaiPerolehanAset = (float) InventarisAset::where('status', 'aktif')->sum('nilai_perolehan');
        $tahunSekarang = (int) date('Y');
        $totalAkumulasiPenyusutan = (float) PenyusutanAset::where('tahun_buku', '<=', $tahunSekarang)->sum('beban_penyusutan');
        $totalNilaiBukuAset = max(0, $totalNilaiPerolehanAset - $totalAkumulasiPenyusutan);

        // 6. Nilai Persediaan Barang Dagang
        $nilaiPersediaan = (float) Barang::where('aktif', true)
            ->selectRaw('SUM(stok_saat_ini * COALESCE(harga_jual_standar, 0)) as total')
            ->value('total') ?? 0;

        // 7. Total Aset Koperasi
        $totalAset = $totalKas + $totalPiutang + $totalNilaiBukuAset + $nilaiPersediaan;

        // 8. Anggota & Pinjaman Aktif
        $activeMembersCount = Anggota::where('status_keanggotaan', 'aktif')->count();
        $activeLoansCount = Pinjaman::where('status', 'aktif')->count();

        // 9. Pendapatan & Beban Berjalan
        $pendapatanKatIds = KategoriTransaksiKeuangan::where('kelompok_laporan', 'PENDAPATAN')->pluck('id_kategori_transaksi');
        $bebanKatIds = KategoriTransaksiKeuangan::where('kelompok_laporan', 'BEBAN')->pluck('id_kategori_transaksi');

        $totalPendapatan = (float) TransaksiKeuangan::whereIn('id_kategori_transaksi', $pendapatanKatIds)
            ->whereIn('status', ['dibukukan', 'terverifikasi'])
            ->sum('nominal');
        $totalBeban = (float) TransaksiKeuangan::whereIn('id_kategori_transaksi', $bebanKatIds)
            ->whereIn('status', ['dibukukan', 'terverifikasi'])
            ->sum('nominal');
        $shuBerjalan = $totalPendapatan - $totalBeban;

        return [
            'totalAset' => $totalAset,
            'totalSimpanan' => $totalSimpanan,
            'totalPiutang' => $totalPiutang,
            'saldoKas' => $totalKas,
            'detailKasBank' => $detailAkun,
            'pendapatanAdmin' => $pendapatanAdmin,
            'totalNilaiBukuAset' => $totalNilaiBukuAset,
            'nilaiPersediaan' => $nilaiPersediaan,
            'totalPendapatan' => $totalPendapatan,
            'totalBeban' => $totalBeban,
            'shuBerjalan' => $shuBerjalan,
            'activeMembersCount' => $activeMembersCount,
            'activeLoansCount' => $activeLoansCount,
            'detailAkun' => $detailAkun,
        ];
    }

    /**
     * Hitung otomatis Penyusutan Aset Tetap Tahunan (bcmath + jurnal DEPRECIATION).
     */
    public static function processPenyusutanTahunan(int $tahunBuku): array
    {
        return DB::transaction(function () use ($tahunBuku) {
            $assets = InventarisAset::where('status', 'aktif')->lockForUpdate()->get();
            $results = [];
            $totalBebanTahun = '0.00';

            foreach ($assets as $asset) {
                $umur = max(1, (int) $asset->umur_manfaat_tahun);
                $nilaiPerolehan = number_format((float) $asset->nilai_perolehan, 2, '.', '');
                $bebanTahunan = bcdiv($nilaiPerolehan, (string) $umur, 2);

                $akumulasiPrevSum = number_format((float) PenyusutanAset::where('id_aset', $asset->id_aset)
                    ->where('tahun_buku', '<', $tahunBuku)
                    ->sum('beban_penyusutan'), 2, '.', '');
                $akumulasiAwal = number_format((float) $asset->akumulasi_penyusutan_awal, 2, '.', '');
                $akumulasiSebelumnya = bcadd($akumulasiPrevSum, $akumulasiAwal, 2);

                $kandidatAkhir = bcadd($akumulasiSebelumnya, $bebanTahunan, 2);
                if (bccomp($kandidatAkhir, $nilaiPerolehan, 2) > 0) {
                    $bebanTahunan = bccomp($nilaiPerolehan, $akumulasiSebelumnya, 2) > 0
                        ? bcsub($nilaiPerolehan, $akumulasiSebelumnya, 2)
                        : '0.00';
                    $akumulasiAkhir = $nilaiPerolehan;
                } else {
                    $akumulasiAkhir = $kandidatAkhir;
                }

                $nilaiBukuAkhir = bcsub($nilaiPerolehan, $akumulasiAkhir, 2);
                if (bccomp($nilaiBukuAkhir, '0.00', 2) < 0) {
                    $nilaiBukuAkhir = '0.00';
                }

                try {
                    $penyusutan = PenyusutanAset::updateOrCreate(
                        [
                            'id_aset' => $asset->id_aset,
                            'tahun_buku' => $tahunBuku,
                        ],
                        [
                            'beban_penyusutan' => $bebanTahunan,
                            'akumulasi_akhir' => $akumulasiAkhir,
                            'nilai_buku_akhir' => $nilaiBukuAkhir,
                        ]
                    );
                } catch (\Illuminate\Database\QueryException $e) {
                    NomorUnikService::syncSequence('penyusutan_aset', 'id_penyusutan_aset');
                    $penyusutan = PenyusutanAset::updateOrCreate(
                        [
                            'id_aset' => $asset->id_aset,
                            'tahun_buku' => $tahunBuku,
                        ],
                        [
                            'beban_penyusutan' => $bebanTahunan,
                            'akumulasi_akhir' => $akumulasiAkhir,
                            'nilai_buku_akhir' => $nilaiBukuAkhir,
                        ]
                    );
                }

                $totalBebanTahun = bcadd($totalBebanTahun, $bebanTahunan, 2);
                $results[] = $penyusutan->load('aset');
            }

            // Buat jurnal DEPRECIATION jika total beban > 0 dan periode OPEN tersedia
            if (bccomp($totalBebanTahun, '0.00', 2) > 0) {
                $tgl = "{$tahunBuku}-12-31";
                $periode = PeriodeAkuntansi::where('status', 'OPEN')
                    ->whereDate('tanggal_mulai', '<=', $tgl)
                    ->whereDate('tanggal_selesai', '>=', $tgl)
                    ->first();
                $coaBeban = AkunAkuntansi::where('kode', '6108')->first();
                $coaAkum = AkunAkuntansi::where('kode', '1402')->first();

                if ($periode && $coaBeban && $coaAkum) {
                    $already = JurnalUmum::where('id_periode_akuntansi', $periode->id)
                        ->where('jenis', 'DEPRECIATION')
                        ->whereDate('tanggal', $tgl)
                        ->exists();
                    if (!$already) {
                        $jurnal = JurnalUmum::create([
                            'nomor' => 'JRN-DEP-' . $tahunBuku . '-' . strtoupper(Str::random(4)),
                            'id_periode_akuntansi' => $periode->id,
                            'tanggal' => $tgl,
                            'jenis' => 'DEPRECIATION',
                            'keterangan' => "Penyusutan Aset Tetap Tahun Buku {$tahunBuku}",
                            'status' => 'POSTED',
                            'dibuat_oleh' => 1,
                            'diposting_oleh' => 1,
                            'diposting_pada' => now(),
                        ]);
                        $jurnal->detail()->createMany([
                            ['id_akun_akuntansi' => $coaBeban->id, 'keterangan' => "Beban Penyusutan {$tahunBuku}", 'debit' => (float) $totalBebanTahun, 'kredit' => 0],
                            ['id_akun_akuntansi' => $coaAkum->id, 'keterangan' => "Akumulasi Penyusutan {$tahunBuku}", 'debit' => 0, 'kredit' => (float) $totalBebanTahun],
                        ]);
                    }
                }
            }

            return $results;
        });
    }

    /**
     * Proses Kalkulasi Massal SHU (Sisa Hasil Usaha) dari Skema & Basis Anggota.
     */
    public static function processBatchShu(array $payload, int $userId): array
    {
        return DB::transaction(function () use ($payload, $userId) {
            $periodeId = $payload['id_periode_shu'] ?? $payload['periodId'] ?? null;
            $skemaId = $payload['id_skema_shu'] ?? $payload['schemeId'] ?? null;

            if (!$periodeId || !$skemaId) {
                throw new \InvalidArgumentException('ID Periode SHU dan ID Skema SHU harus disertakan.');
            }

            $periode = PeriodeShu::findOrFail($periodeId);
            $skema = SkemaShu::findOrFail($skemaId);

            // Dapatkan seluruh komponen skema
            $komponenList = KomponenSkemaShu::where('id_skema_shu', $skemaId)->orderBy('urutan')->get();

            // Total dasar SHU setelah pajak
            $tax = (float) ($payload['taxAndAdjustments'] ?? $payload['pajak_penghasilan'] ?? $periode->pajak_penghasilan ?? 0);
            $shuKotor = (float) ($periode->shu_sebelum_pajak > 0 ? $periode->shu_sebelum_pajak : ($periode->total_pendapatan - $periode->total_beban));
            $dasarPembagian = max(0, $shuKotor - $tax);

            $periode->update([
                'id_skema_shu' => $skemaId,
                'pajak_penghasilan' => $tax,
                'shu_setelah_pajak' => $dasarPembagian,
                'status' => 'dihitung',
                'dihitung_oleh' => $userId,
            ]);

            // Hapus hasil alokasi & penerima lama jika ada
            HasilAlokasiShu::where('id_periode_shu', $periodeId)->delete();
            HasilShuPenerima::where('id_periode_shu', $periodeId)->delete();

            // 1. Simpan Alokasi per Komponen
            $alokasiMap = [];
            foreach ($komponenList as $k) {
                $pct = (float) $k->persentase;
                $indukAlokasi = $k->id_komponen_induk ? ($alokasiMap[$k->id_komponen_induk] ?? $dasarPembagian) : $dasarPembagian;
                $nominal = round(($pct / 100) * $indukAlokasi, 2);
                $alokasiMap[$k->id_komponen] = $nominal;

                HasilAlokasiShu::create([
                    'id_periode_shu' => $periodeId,
                    'id_komponen' => $k->id_komponen,
                    'persentase_snapshot' => $pct,
                    'dasar_alokasi' => $indukAlokasi,
                    'nominal_alokasi' => $nominal,
                ]);
            }

            // 2. Hitung Pembagian Anggota (gunakan daftar members dari payload atau hitung otomatis dari DB)
            $membersData = $payload['members'] ?? $payload['anggota'] ?? [];
            if (empty($membersData)) {
                $yr = (int) $periode->tahun_buku;
                $startDt = "{$yr}-01-01";
                $endDt = "{$yr}-12-31";
                $membersData = Anggota::where('status_keanggotaan', 'aktif')->get()->map(function ($m) use ($startDt, $endDt) {
                    $basic = (float) DB::table('transaksi_simpanan as ts')
                        ->join('simpanan as s', 'ts.id_simpanan', '=', 's.id_simpanan')
                        ->join('jenis_simpanan as js', 's.id_jenis_simpanan', '=', 'js.id_jenis_simpanan')
                        ->where('ts.id_anggota', $m->id_anggota)->where('ts.status', 'diterima')
                        ->whereRaw("UPPER(js.kode) = 'POKOK'")->whereDate('ts.tanggal_pembayaran', '<=', $endDt)
                        ->selectRaw("COALESCE(SUM(CASE WHEN ts.jenis_transaksi = 'setor' THEN ts.nominal ELSE -ts.nominal END), 0) as t")->value('t');
                    $wajib = (float) DB::table('transaksi_simpanan as ts')
                        ->join('simpanan as s', 'ts.id_simpanan', '=', 's.id_simpanan')
                        ->join('jenis_simpanan as js', 's.id_jenis_simpanan', '=', 'js.id_jenis_simpanan')
                        ->where('ts.id_anggota', $m->id_anggota)->where('ts.status', 'diterima')
                        ->whereRaw("UPPER(js.kode) = 'WAJIB'")->whereDate('ts.tanggal_pembayaran', '<=', $endDt)
                        ->selectRaw("COALESCE(SUM(CASE WHEN ts.jenis_transaksi = 'setor' THEN ts.nominal ELSE -ts.nominal END), 0) as t")->value('t');
                    $jasa = (float) DB::table('detail_pembayaran_pinjaman as dpp')
                        ->join('pembayaran_pinjaman as pp', 'dpp.id_pembayaran_pinjaman', '=', 'pp.id_pembayaran_pinjaman')
                        ->join('pinjaman as p', 'pp.id_pinjaman', '=', 'p.id_pinjaman')
                        ->where('p.id_anggota', $m->id_anggota)->whereIn('dpp.jenis_komponen', ['jasa', 'administrasi'])
                        ->whereBetween('pp.tanggal_pembayaran', [$startDt, $endDt])->sum('dpp.nominal');
                    $beli = (float) DB::table('penjualan_barang')
                        ->where('id_anggota', $m->id_anggota)->whereIn('status', ['selesai', 'completed', 'POSTED'])
                        ->whereBetween('tanggal_penjualan', [$startDt, $endDt])->sum('total_penjualan');
                    return [
                        'memberId' => (string) $m->id_anggota,
                        'name' => $m->nama_lengkap,
                        'basicSavings' => max(0.0, $basic),
                        'mandatorySavings' => max(0.0, $wajib),
                        'loanService' => max(0.0, $jasa),
                        'purchases' => max(0.0, $beli),
                    ];
                })->all();
            }

            $taxRatePersen = (float) (PengaturanSistem::where('kunci', 'pajak_shu_anggota_persen')->value('nilai') ?? 10.0);
            $taxMultiplier = max(0.0, $taxRatePersen / 100.0);

            if (!empty($membersData)) {
                $totSimpanan = 0;
                $totJasaPinjaman = 0;
                $totPembelian = 0;

                foreach ($membersData as $m) {
                    $totSimpanan += (float) (($m['basicSavings'] ?? 0) + ($m['mandatorySavings'] ?? 0));
                    $totJasaPinjaman += (float) ($m['loanService'] ?? 0);
                    $totPembelian += (float) ($m['purchases'] ?? 0);
                }

                // Cari alokasi komponen anggota
                $kompSimpanan = $komponenList->firstWhere('kode_komponen', 'ANGGOTA_SIMPANAN')
                    ?? $komponenList->first(fn ($k) => strtoupper((string) $k->distribution_method) === 'SAVINGS');
                $kompPinjaman = $komponenList->firstWhere('kode_komponen', 'ANGGOTA_PINJAMAN')
                    ?? $komponenList->first(fn ($k) => strtoupper((string) $k->distribution_method) === 'LOAN_SERVICE');
                $kompPembelian = $komponenList->firstWhere('kode_komponen', 'ANGGOTA_PEMBELIAN')
                    ?? $komponenList->first(fn ($k) => strtoupper((string) $k->distribution_method) === 'PURCHASES');

                $allocSimpanan = $kompSimpanan ? ($alokasiMap[$kompSimpanan->id_komponen] ?? 0) : 0;
                $allocPinjaman = $kompPinjaman ? ($alokasiMap[$kompPinjaman->id_komponen] ?? 0) : 0;
                $allocPembelian = $kompPembelian ? ($alokasiMap[$kompPembelian->id_komponen] ?? 0) : 0;

                foreach ($membersData as $m) {
                    $memberIdStr = $m['memberId'] ?? $m['id_anggota'] ?? null;
                    $anggota = Anggota::where('nomor_anggota', $memberIdStr)->orWhere('id_anggota', $memberIdStr)->first();

                    $simpAnggota = (float) (($m['basicSavings'] ?? 0) + ($m['mandatorySavings'] ?? 0));
                    $jasaAnggota = (float) ($m['loanService'] ?? 0);
                    $beliAnggota = (float) ($m['purchases'] ?? 0);

                    $shareSimp = $totSimpanan > 0 ? ($simpAnggota / $totSimpanan) * $allocSimpanan : 0;
                    $sharePinj = $totJasaPinjaman > 0 ? ($jasaAnggota / $totJasaPinjaman) * $allocPinjaman : 0;
                    $shareBeli = $totPembelian > 0 ? ($beliAnggota / $totPembelian) * $allocPembelian : 0;

                    $bruto = round($shareSimp + $sharePinj + $shareBeli, 2);
                    $pajakMember = round($bruto * $taxMultiplier, 2);
                    $bersih = max(0, round($bruto - $pajakMember, 2));

                    $penerima = HasilShuPenerima::create([
                        'id_periode_shu' => $periodeId,
                        'id_anggota' => $anggota ? $anggota->id_anggota : null,
                        'id_pengguna' => $anggota ? $anggota->id_pengguna : null,
                        'jenis_penerima' => 'anggota',
                        'nama_penerima_snapshot' => $m['name'] ?? ($anggota ? $anggota->nama_lengkap : 'Anggota'),
                        'nominal_shu_bruto' => $bruto,
                        'potongan_pajak' => $pajakMember,
                        'nominal_shu_bersih' => $bersih,
                        'total_dibayar' => 0,
                        'status_pembayaran' => 'belum',
                    ]);

                    // Simpan detail kontribusi komponen
                    if ($kompSimpanan) {
                        DetailHasilShu::create([
                            'id_hasil_shu' => $penerima->id_hasil_shu,
                            'id_komponen' => $kompSimpanan->id_komponen,
                            'nilai_basis_penerima' => $simpAnggota,
                            'total_basis_komponen' => $totSimpanan,
                            'nominal_shu' => round($shareSimp, 2),
                        ]);
                    }
                    if ($kompPinjaman) {
                        DetailHasilShu::create([
                            'id_hasil_shu' => $penerima->id_hasil_shu,
                            'id_komponen' => $kompPinjaman->id_komponen,
                            'nilai_basis_penerima' => $jasaAnggota,
                            'total_basis_komponen' => $totJasaPinjaman,
                            'nominal_shu' => round($sharePinj, 2),
                        ]);
                    }
                    if ($kompPembelian) {
                        DetailHasilShu::create([
                            'id_hasil_shu' => $penerima->id_hasil_shu,
                            'id_komponen' => $kompPembelian->id_komponen,
                            'nilai_basis_penerima' => $beliAnggota,
                            'total_basis_komponen' => $totPembelian,
                            'nominal_shu' => round($shareBeli, 2),
                        ]);
                    }
                }
            }

            // 3. Simpan Penerima Non-Anggota (pengurus, pengawas, karyawan, dana)
            foreach ($komponenList as $k) {
                $jenisPenerima = strtolower((string) $k->jenis_penerima);
                if (in_array($jenisPenerima, ['pengurus', 'pengawas', 'karyawan', 'dana'], true)) {
                    $allocNom = (float) ($alokasiMap[$k->id_komponen] ?? 0);
                    if ($allocNom <= 0) {
                        continue;
                    }
                    $penerimaNon = HasilShuPenerima::create([
                        'id_periode_shu' => $periodeId,
                        'id_anggota' => null,
                        'id_pengguna' => null,
                        'jenis_penerima' => $jenisPenerima,
                        'nama_penerima_snapshot' => $k->nama_komponen,
                        'nominal_shu_bruto' => $allocNom,
                        'potongan_pajak' => 0,
                        'nominal_shu_bersih' => $allocNom,
                        'total_dibayar' => 0,
                        'status_pembayaran' => 'belum',
                    ]);
                    DetailHasilShu::create([
                        'id_hasil_shu' => $penerimaNon->id_hasil_shu,
                        'id_komponen' => $k->id_komponen,
                        'nilai_basis_penerima' => $allocNom,
                        'total_basis_komponen' => $allocNom,
                        'nominal_shu' => $allocNom,
                    ]);
                }
            }

            return [
                'id_periode_shu' => $periodeId,
                'status' => 'dihitung',
                'shu_sebelum_pajak' => $shuKotor,
                'pajak_penghasilan' => $tax,
                'shu_setelah_pajak' => $dasarPembagian,
                'total_alokasi' => count($alokasiMap),
                'total_penerima' => HasilShuPenerima::where('id_periode_shu', $periodeId)->count(),
            ];
        });
    }
}

