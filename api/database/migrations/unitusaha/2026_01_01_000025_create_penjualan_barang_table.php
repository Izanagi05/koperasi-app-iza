<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('penjualan_barang', function (Blueprint $table) {
            $table->id('id_penjualan_barang');
            $table->string('nomor_penjualan')->unique();
            $table->date('tanggal_penjualan');
            $table->foreignId('id_anggota')->nullable()->constrained('anggota', 'id_anggota')->cascadeOnUpdate()->nullOnDelete();
            $table->string('nama_pembeli')->nullable();
            $table->decimal('total_penjualan', 18, 2)->default(0);
            $table->string('status')->default('selesai');
            $table->foreignId('id_transaksi_keuangan')->nullable()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('dicatat_oleh')->constrained('users')->cascadeOnUpdate();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('penjualan_barang');
    }
};
