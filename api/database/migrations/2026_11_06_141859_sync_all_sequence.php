<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
     private array $tables = [
        // Bawaan Laravel / auth
        'users'                       => 'id',
        'personal_access_tokens'      => 'id',
        'failed_jobs'                 => 'id',

        // Sistem
        'peran'                       => 'id_peran',
        'hak_akses'                   => 'id_hak_akses',
        'log_audit'                   => 'id_log_audit',
        'pengaturan_sistem'           => 'id_pengaturan',

        // Keanggotaan
        'anggota'                     => 'id_anggota',

        // Keuangan
        'akun_kas_bank'               => 'id_akun_kas_bank',
        'kategori_transaksi_keuangan' => 'id_kategori_transaksi',
        'transaksi_keuangan'          => 'id_transaksi_keuangan',

        // Simpanan
        'jenis_simpanan'              => 'id_jenis_simpanan',
        'simpanan'                    => 'id_simpanan',
        'transaksi_simpanan'          => 'id_transaksi_simpanan',

        // Pinjaman
        'jenis_pinjaman'              => 'id_jenis_pinjaman',
        'pinjaman'                    => 'id_pinjaman',
        'pencairan_pinjaman'          => 'id_pencairan',
        'periode_pinjaman'            => 'id_periode_pinjaman',
        'angsuran_pinjaman'           => 'id_angsuran',
        'pembayaran_pinjaman'         => 'id_pembayaran_pinjaman',
        'detail_pembayaran_pinjaman'  => 'id_detail_pembayaran',

        // Unit usaha
        'kategori_barang'             => 'id_kategori_barang',
        'barang'                      => 'id_barang',
        'pembelian_barang'            => 'id_pembelian_barang',
        'detail_pembelian_barang'     => 'id_detail_pembelian',
        'penjualan_barang'            => 'id_penjualan_barang',
        'detail_penjualan_barang'     => 'id_detail_penjualan',

        // Aset
        'inventaris_aset'             => 'id_aset',
        'penyusutan_aset'             => 'id_penyusutan_aset',

        // SHU
        'skema_shu'                   => 'id_skema_shu',
        'komponen_skema_shu'          => 'id_komponen',
        'periode_shu'                 => 'id_periode_shu',
        'hasil_alokasi_shu'           => 'id_hasil_alokasi',
        'hasil_shu_penerima'          => 'id_hasil_shu',
        'detail_hasil_shu'            => 'id_detail_hasil',
        'pembayaran_shu'              => 'id_pembayaran_shu',
    ];

    public function up(): void
    {
        // Hanya relevan untuk PostgreSQL.
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        foreach ($this->tables as $table => $column) {
            if (! Schema::hasTable($table) || ! Schema::hasColumn($table, $column)) {
                continue;
            }

            // Lewati jika kolom tidak punya sequence.
            $sequence = DB::selectOne(
                'SELECT pg_get_serial_sequence(?, ?) AS seq',
                ['"' . $table . '"', $column]
            )->seq ?? null;

            if (! $sequence) {
                continue;
            }

            // Tabel kosong  -> sequence di 1, is_called=false (insert berikutnya id = 1)
            // Tabel ada data -> sequence di MAX(id),  insert berikutnya id = MAX + 1
            DB::statement("
                SELECT setval(
                    '{$sequence}',
                    COALESCE((SELECT MAX(\"{$column}\") FROM \"{$table}\"), 1),
                    EXISTS (SELECT 1 FROM \"{$table}\")
                )
            ");
        }
    }


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
