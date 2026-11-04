<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembelian_barang', function (Blueprint $table) {
            $table->id('id_pembelian_barang');
            $table->string('nomor_pembelian')->unique();
            $table->date('tanggal_pembelian');
            $table->string('nama_pemasok')->nullable();
            $table->decimal('total_pembelian', 18, 2)->default(0);
            $table->string('status')->default('draft');
            $table->foreignId('id_transaksi_keuangan')->nullable()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('dicatat_oleh')->constrained('users')->cascadeOnUpdate();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembelian_barang');
    }
};
