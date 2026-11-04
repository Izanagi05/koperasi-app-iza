<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('barang', function (Blueprint $table) {
            $table->id('id_barang');
            $table->string('kode_barang')->unique();
            $table->string('nama_barang');
            $table->foreignId('id_kategori_barang')->constrained('kategori_barang', 'id_kategori_barang')->cascadeOnUpdate();
            $table->string('satuan');
            $table->decimal('harga_jual_standar', 18, 2)->nullable();
            $table->decimal('stok_saat_ini', 15, 3)->default(0);
            $table->boolean('aktif')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('barang');
    }
};
