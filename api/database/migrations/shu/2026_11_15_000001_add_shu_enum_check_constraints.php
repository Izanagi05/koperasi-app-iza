<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE skema_shu ADD CONSTRAINT chk_skema_shu_status CHECK (status IN ('draft', 'aktif', 'disetujui', 'non-aktif'))");
            DB::statement("ALTER TABLE komponen_skema_shu ADD CONSTRAINT chk_komponen_dasar_perhitungan CHECK (dasar_perhitungan IN ('tetap', 'simpanan', 'pinjaman', 'jasa_pinjaman', 'pembelian', 'transaksi', 'per_peran'))");
            DB::statement("ALTER TABLE komponen_skema_shu ADD CONSTRAINT chk_komponen_jenis_penerima CHECK (jenis_penerima IN ('anggota', 'pengurus', 'pengawas', 'karyawan', 'dana', 'pengurus_pengawas'))");
            DB::statement("ALTER TABLE periode_shu ADD CONSTRAINT chk_periode_shu_status CHECK (status IN ('persiapan', 'dihitung', 'diperiksa', 'disetujui', 'selesai', 'dibatalkan'))");
            DB::statement("ALTER TABLE hasil_shu_penerima ADD CONSTRAINT chk_hasil_penerima_jenis CHECK (jenis_penerima IN ('anggota', 'pengurus', 'pengawas', 'karyawan', 'dana', 'pengurus_pengawas'))");
            DB::statement("ALTER TABLE hasil_shu_penerima ADD CONSTRAINT chk_hasil_penerima_status CHECK (status_pembayaran IN ('belum', 'sebagian', 'lunas'))");
            DB::statement("ALTER TABLE pembayaran_shu ADD CONSTRAINT chk_pembayaran_shu_metode CHECK (metode_pembayaran IN ('tunai', 'transfer', 'simpanan', 'pemindahbukuan'))");
            DB::statement("ALTER TABLE pembayaran_shu ADD CONSTRAINT chk_pembayaran_shu_status CHECK (status IN ('menunggu', 'dibayar', 'diterima', 'ditolak'))");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE skema_shu DROP CONSTRAINT IF EXISTS chk_skema_shu_status");
            DB::statement("ALTER TABLE komponen_skema_shu DROP CONSTRAINT IF EXISTS chk_komponen_dasar_perhitungan");
            DB::statement("ALTER TABLE komponen_skema_shu DROP CONSTRAINT IF EXISTS chk_komponen_jenis_penerima");
            DB::statement("ALTER TABLE periode_shu DROP CONSTRAINT IF EXISTS chk_periode_shu_status");
            DB::statement("ALTER TABLE hasil_shu_penerima DROP CONSTRAINT IF EXISTS chk_hasil_penerima_jenis");
            DB::statement("ALTER TABLE hasil_shu_penerima DROP CONSTRAINT IF EXISTS chk_hasil_penerima_status");
            DB::statement("ALTER TABLE pembayaran_shu DROP CONSTRAINT IF EXISTS chk_pembayaran_shu_metode");
            DB::statement("ALTER TABLE pembayaran_shu DROP CONSTRAINT IF EXISTS chk_pembayaran_shu_status");
        }
    }
};
