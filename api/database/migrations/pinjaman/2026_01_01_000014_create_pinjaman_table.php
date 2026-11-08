<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pinjaman', function (Blueprint $table) {
            $table->id('id_pinjaman');
            $table->foreignId('id_anggota')->constrained('anggota', 'id_anggota')->cascadeOnUpdate();
            $table->foreignId('id_penyetuju_satu')->nullable()->constrained('users', 'id')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('id_penyetuju_dua')->nullable()->constrained('users', 'id')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('id_jenis_pinjaman')->constrained('jenis_pinjaman', 'id_jenis_pinjaman')->cascadeOnUpdate();
            $table->string('nomor_pengajuan')->unique(); 
            $table->decimal('jumlah_pokok_pengajuan', 18, 2);
            $table->decimal('jumlah_pokok_disetujui', 18, 2)->nullable();
            $table->unsignedSmallInteger('tenor_bulan_diajukan');
            $table->unsignedSmallInteger('tenor_bulan_disetujui')->nullable();
            $table->text('tujuan')->nullable();
            /**
             * ========================================================================
             * PENJELASAN SIKLUS STATUS PINJAMAN (ALUR BISNIS KOPERASI)
             * ========================================================================
             * 1. pengajuan  : Data baru diinput Bendahara. Menunggu evaluasi & ACC Ketua.
             * 2. disetujui  : Sudah di-ACC Ketua. Uang belum keluar. Masuk antrean pencairan.
             * 3. ditolak    : Pengajuan dinilai berisiko dan ditolak oleh Ketua. Transaksi berhenti.
             * 4. dibatalkan : Calon peminjam batal pinjam SEBELUM uang kas diserahkan Bendahara.
             * 5. aktif      : Uang sudah diserahkan/ditransfer. Tabel `angsuran_pinjaman` mulai menagih.
             * 6. lunas      : Seluruh tagihan pokok dan jasa/bunga telah terbayar 100%.
             * 7. macet      : Kredit Bermasalah (NPL). Peminjam menunggak lebih dari 3-6 bulan.
             * ========================================================================
             */
           $table->enum('status', [
    'diajukan',
    'disetujui',
    'ditolak',
    'dibatalkan',
    'aktif',
    'lunas',
    'macet'
])->default('diajukan');
$table->enum('skema_pembayaran', ['tetap', 'bebas'])->default('bebas');
            $table->decimal('total_kewajiban', 18, 2)->default(0);
            $table->decimal('sisa_pinjaman', 18, 2)->default(0);
            $table->foreignId('diubah_oleh')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->date('tanggal_pengajuan');
            $table->timestamp('waktu_penyetujuan_satu')->nullable();
            $table->timestamp('waktu_penyetujuan_dua')->nullable();
            $table->timestamp('diajukan_pada')->nullable();
            $table->timestamp('disetujui_pada')->nullable();
            $table->timestamp('dicairkan_pada')->nullable();
            $table->timestamp('dilunasi_pada')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pinjaman');
    }
};
