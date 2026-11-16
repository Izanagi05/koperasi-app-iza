<?php

namespace App\Services;

use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\JenisSimpanan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class NomorUnikService
{
    /**
     * Sinkronisasi sequence PostgreSQL dengan MAX(id) pada tabel tertentu.
     */
    public static function syncSequence(string $table, string $column): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        if (!Schema::hasTable($table) || !Schema::hasColumn($table, $column)) {
            return;
        }

        $seq = DB::selectOne("SELECT pg_get_serial_sequence('\"{$table}\"', '{$column}') AS seq")->seq ?? null;
        if (!$seq) {
            return;
        }

        DB::statement("
            SELECT setval(
                '{$seq}',
                COALESCE((SELECT MAX(\"{$column}\") FROM \"{$table}\"), 1),
                EXISTS (SELECT 1 FROM \"{$table}\")
            )
        ");
    }

    /**
     * Generate Nomor Registrasi Calon Anggota.
     * Format: REG-YYYYMM-XXXX (berdasarkan data ID / jumlah data yang ada)
     */
    public static function generateNomorRegister(?int $id = null): string
    {
        $ym = now()->format('Ym');
        $prefix = 'REG-' . $ym . '-';

        $maxId = (int) (DB::table('anggota')->max('id_anggota') ?? 0);
        $totalCount = DB::table('anggota')->count();
        $next = max($maxId, $totalCount) + 1;

        if ($id !== null && $id >= $next) {
            $next = $id;
        }

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('anggota')
                ->where('nomor_register', $candidate)
                ->orWhere('nomor_anggota', $candidate)
                ->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Anggota Resmi (Aktif).
     * Format: ANG-YYYYMM-XXXX (berdasarkan data ID / jumlah data yang ada)
     */
    public static function generateNomorAnggota(?int $id = null): string
    {
        $ym = now()->format('Ym');
        $prefix = 'ANG-' . $ym . '-';

        $maxId = (int) (DB::table('anggota')->max('id_anggota') ?? 0);
        $totalCount = DB::table('anggota')->count();
        $next = max($maxId, $totalCount) + 1;

        if ($id !== null && $id >= $next) {
            $next = $id;
        }

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('anggota')->where('nomor_anggota', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Rekening Simpanan.
     * Format:
     * - Pokok: SP-XXXX (atau SP-XXXX-01)
     * - Lainnya: SIMP-{KODE}-XXXX
     */
    public static function generateNomorRekeningSimpanan(int|string $idAnggota, int|string $idOrKodeJenis): string
    {
        $idAnggotaInt = (int) $idAnggota;
        $kode = 'POKOK';

        if (is_numeric($idOrKodeJenis)) {
            $jenis = DB::table('jenis_simpanan')->where('id_jenis_simpanan', (int) $idOrKodeJenis)->first();
            if ($jenis) {
                $kode = strtoupper($jenis->kode);
            }
        } else {
            $kode = strtoupper((string) $idOrKodeJenis);
        }

        if ($kode === 'POKOK') {
            $base = sprintf('SP-%04d', $idAnggotaInt);
        } else {
            $base = sprintf('SIMP-%s-%04d', $kode, $idAnggotaInt);
        }

        $candidate = $base;
        $counter = 1;

        while (DB::table('simpanan')->where('nomor_rekening_simpanan', $candidate)->exists()) {
            $candidate = sprintf('%s-%02d', $base, $counter);
            $counter++;
        }

        return $candidate;
    }

    /**
     * Generate Nomor Pengajuan Pinjaman.
     * Format: PJM-YYYYMMDD-XXXX (berdasarkan data ID / urutan pinjaman yang ada)
     */
    public static function generateNomorPengajuanPinjaman(): string
    {
        $ymd = now()->format('Ymd');
        $prefix = 'PJM-' . $ymd . '-';

        $maxId = (int) (DB::table('pinjaman')->max('id_pinjaman') ?? 0);
        $totalCount = DB::table('pinjaman')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('pinjaman')->where('nomor_pengajuan', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Referensi Pencairan Pinjaman.
     * Format: PCR-YYYYMMDD-XXXX (berdasarkan data ID pencairan yang ada)
     */
    public static function generateNomorPencairanPinjaman(): string
    {
        $ymd = now()->format('Ymd');
        $prefix = 'PCR-' . $ymd . '-';

        $maxId = (int) (DB::table('pencairan_pinjaman')->max('id_pencairan') ?? 0);
        $totalCount = DB::table('pencairan_pinjaman')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('pencairan_pinjaman')->where('nomor_referensi', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Kwitansi Pembayaran Pinjaman.
     * Format: KW-YYYYMMDD-XXXX (berdasarkan data pembayaran yang ada)
     */
    public static function generateNomorKwitansiPembayaranPinjaman(): string
    {
        $ymd = now()->format('Ymd');
        $prefix = 'KW-' . $ymd . '-';

        $maxId = (int) (DB::table('pembayaran_pinjaman')->max('id_pembayaran_pinjaman') ?? 0);
        $totalCount = DB::table('pembayaran_pinjaman')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('pembayaran_pinjaman')->where('nomor_kwitansi', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Transaksi Keuangan (Kas/Bank).
     * Format: TRX-YYYYMMDD-XXXX / TRX-{MODUL}-{ARAH}-YYYYMMDD-XXXX
     * Berkelanjutan mengikuti data transaksi keuangan tertinggi yang ada di database.
     */
    public static function generateNomorTransaksiKeuangan(string $prefix = 'TRX', ?int $refId = null): string
    {
        $ymd = now()->format('Ymd');
        $cleanPrefix = strtoupper(trim($prefix));
        $fullPrefix = $cleanPrefix . '-' . $ymd . '-';

        // Cari nomor urut tertinggi dari transaksi_keuangan yang ada (tidak di-reset ke 1)
        $maxId = (int) (DB::table('transaksi_keuangan')->max('id_transaksi_keuangan') ?? 0);
        $totalCount = DB::table('transaksi_keuangan')->count();
        $next = max($maxId, $totalCount) + 1;

        if ($refId !== null && $refId >= $next) {
            $next = $refId;
        }

        do {
            $candidate = sprintf('%s%04d', $fullPrefix, $next);
            $exists = DB::table('transaksi_keuangan')->where('nomor_transaksi', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 9999999);

        return sprintf('%s%04d', $fullPrefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Kode Barang Persediaan Unit Usaha.
     * Format: BRG-XXXX (berdasarkan data barang yang ada)
     */
    public static function generateKodeBarang(): string
    {
        $maxId = (int) (DB::table('barang')->max('id_barang') ?? 0);
        $totalCount = DB::table('barang')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('BRG-%04d', $next);
            $exists = DB::table('barang')->where('kode_barang', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('BRG-%04d', mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Pembelian Barang.
     * Format: PB-YYYYMMDD-XXXX (berdasarkan data pembelian yang ada)
     */
    public static function generateNomorPembelianBarang(): string
    {
        $ymd = now()->format('Ymd');
        $prefix = 'PB-' . $ymd . '-';

        $maxId = (int) (DB::table('pembelian_barang')->max('id_pembelian_barang') ?? 0);
        $totalCount = DB::table('pembelian_barang')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('pembelian_barang')->where('nomor_pembelian', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Penjualan Barang.
     * Format: PJ-YYYYMMDD-XXXX (berdasarkan data penjualan yang ada)
     */
    public static function generateNomorPenjualanBarang(): string
    {
        $ymd = now()->format('Ymd');
        $prefix = 'PJ-' . $ymd . '-';

        $maxId = (int) (DB::table('penjualan_barang')->max('id_penjualan_barang') ?? 0);
        $totalCount = DB::table('penjualan_barang')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('penjualan_barang')->where('nomor_penjualan', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Kode Aset Inventaris.
     * Format: AST-YYYY-XXXX (berdasarkan data aset yang ada)
     */
    public static function generateKodeAset(?int $year = null): string
    {
        $y = $year ?? (int) now()->format('Y');
        $prefix = 'AST-' . $y . '-';

        $maxId = (int) (DB::table('inventaris_aset')->max('id_aset') ?? 0);
        $totalCount = DB::table('inventaris_aset')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('inventaris_aset')->where('kode_aset', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }

    /**
     * Generate Nomor Referensi Pembayaran SHU.
     * Format: SHU-PAY-YYYYMMDD-XXXX (berdasarkan data pembayaran SHU yang ada)
     */
    public static function generateNomorReferensiShu(): string
    {
        $ymd = now()->format('Ymd');
        $prefix = 'SHU-PAY-' . $ymd . '-';

        $maxId = (int) (DB::table('pembayaran_shu')->max('id_pembayaran_shu') ?? 0);
        $totalCount = DB::table('pembayaran_shu')->count();
        $next = max($maxId, $totalCount) + 1;

        do {
            $candidate = sprintf('%s%04d', $prefix, $next);
            $exists = DB::table('pembayaran_shu')->where('nomor_referensi', $candidate)->exists();
            if (!$exists) {
                return $candidate;
            }
            $next++;
        } while ($next < 999999);

        return sprintf('%s%04d', $prefix, mt_rand(1000, 9999));
    }
}
