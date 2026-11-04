<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kategori_transaksi_keuangan', function (Blueprint $table) {
            $table->id('id_kategori_transaksi');
            $table->string('kode')->unique();
            $table->string('nama');
            $table->string('arah_transaksi');
            $table->string('kelompok_laporan');
            $table->string('pos_laporan')->nullable();
            $table->boolean('perlu_verifikasi')->default(false);
            $table->boolean('status_aktif')->default(true);
            $table->text('deskripsi')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kategori_transaksi_keuangan');
    }
};
