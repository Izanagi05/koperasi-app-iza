<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('angsuran_pinjaman', function (Blueprint $table) {
            $table->id('id_angsuran');
            $table->foreignId('id_periode_pinjaman')->constrained('periode_pinjaman', 'id_periode_pinjaman')->cascadeOnUpdate()->cascadeOnDelete();
            $table->unsignedSmallInteger('nomor_angsuran');
            $table->date('tanggal_jatuh_tempo');
            $table->decimal('jumlah_pokok', 18, 2)->default(0);
            $table->decimal('jumlah_jasa', 18, 2)->default(0);
            $table->decimal('jumlah_biaya_administrasi', 18, 2)->default(0);
            $table->decimal('total_tagihan', 18, 2)->default(0);
            $table->decimal('jumlah_dibayar', 18, 2)->default(0);
            $table->decimal('sisa_tagihan', 18, 2)->default(0);
            $table->enum('status', ['belum_bayar', 'lunas', 'terlambat'])->default('belum_bayar');
            $table->timestamps();
            $table->unique(['id_periode_pinjaman', 'nomor_angsuran']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('angsuran_pinjaman');
    }
};
