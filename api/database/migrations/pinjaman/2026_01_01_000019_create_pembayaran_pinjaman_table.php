<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembayaran_pinjaman', function (Blueprint $table) {
            $table->id('id_pembayaran_pinjaman');
            $table->foreignId('id_pinjaman')->constrained('pinjaman', 'id_pinjaman')->cascadeOnUpdate();
            $table->foreignId('id_angsuran')->nullable()->constrained('angsuran_pinjaman', 'id_angsuran')->cascadeOnUpdate()->nullOnDelete();
            $table->decimal('nominal', 18, 2);
            $table->date('tanggal_pembayaran');
            $table->string('metode_pembayaran');
            $table->string('nomor_kwitansi')->unique();
            $table->string('status')->default('menunggu_verifikasi');
            $table->foreignId('id_transaksi_keuangan')->nullable()->unique()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('dicatat_oleh')->constrained('users')->cascadeOnUpdate();
            $table->foreignId('diverifikasi_oleh')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->timestamp('diverifikasi_pada')->nullable();
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembayaran_pinjaman');
    }
};
