<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_pembayaran_pinjaman', function (Blueprint $table) {
            $table->id('id_detail_pembayaran');
            $table->foreignId('id_pembayaran_pinjaman')->constrained('pembayaran_pinjaman', 'id_pembayaran_pinjaman')->cascadeOnUpdate()->cascadeOnDelete();
            $table->string('jenis_komponen');
            $table->decimal('nominal', 18, 2);
            $table->text('catatan')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_pembayaran_pinjaman');
    }
};
