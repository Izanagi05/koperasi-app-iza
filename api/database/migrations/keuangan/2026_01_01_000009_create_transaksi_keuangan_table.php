<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transaksi_keuangan', function (Blueprint $table) {
            $table->id('id_transaksi_keuangan');
            $table->string('nomor_transaksi')->unique();
            $table->foreignId('id_kategori_transaksi')->constrained('kategori_transaksi_keuangan', 'id_kategori_transaksi')->cascadeOnUpdate();
            $table->decimal('nominal', 18, 2);
            $table->date('tanggal_transaksi');
            $table->string('metode_pembayaran')->nullable();
            $table->foreignId('id_akun_kas_asal')->nullable()->constrained('akun_kas_bank', 'id_akun_kas_bank')->cascadeOnUpdate();
            $table->foreignId('id_akun_kas_tujuan')->nullable()->constrained('akun_kas_bank', 'id_akun_kas_bank')->cascadeOnUpdate();
            $table->string('referensi_modul')->nullable();
            $table->unsignedBigInteger('referensi_id')->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('status')->default('draft');
            $table->foreignId('dicatat_oleh')->constrained('users')->cascadeOnUpdate();
            $table->foreignId('diverifikasi_oleh')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->timestamp('diverifikasi_pada')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transaksi_keuangan');
    }
};
