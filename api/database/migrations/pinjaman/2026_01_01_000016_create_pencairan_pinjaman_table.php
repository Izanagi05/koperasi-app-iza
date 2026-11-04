<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pencairan_pinjaman', function (Blueprint $table) {
            $table->id('id_pencairan');
            $table->foreignId('id_pinjaman')->constrained('pinjaman', 'id_pinjaman')->cascadeOnUpdate();
            $table->decimal('nominal', 18, 2);
            $table->date('tanggal_pencairan');
            $table->string('metode_pembayaran');
            $table->string('nomor_referensi')->nullable();
            $table->string('status')->default('menunggu');
            $table->foreignId('id_transaksi_keuangan')->nullable()->unique()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('diproses_oleh')->constrained('users')->cascadeOnUpdate();
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pencairan_pinjaman');
    }
};
