<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_penjualan_barang', function (Blueprint $table) {
            $table->id('id_detail_penjualan');
            $table->foreignId('id_penjualan_barang')->constrained('penjualan_barang', 'id_penjualan_barang')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_barang')->constrained('barang', 'id_barang')->cascadeOnUpdate();
            $table->decimal('kuantitas', 15, 3);
            $table->decimal('harga_jual_satuan', 18, 2);
            $table->decimal('biaya_perolehan_satuan', 18, 2);
            $table->decimal('subtotal_penjualan', 18, 2);
            $table->decimal('subtotal_hpp', 18, 2);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_penjualan_barang');
    }
};
