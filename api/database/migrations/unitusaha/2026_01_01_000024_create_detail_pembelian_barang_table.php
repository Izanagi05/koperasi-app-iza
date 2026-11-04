<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_pembelian_barang', function (Blueprint $table) {
            $table->id('id_detail_pembelian');
            $table->foreignId('id_pembelian_barang')->constrained('pembelian_barang', 'id_pembelian_barang')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_barang')->constrained('barang', 'id_barang')->cascadeOnUpdate();
            $table->decimal('kuantitas', 15, 3);
            $table->decimal('harga_satuan', 18, 2);
            $table->decimal('subtotal', 18, 2);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_pembelian_barang');
    }
};
