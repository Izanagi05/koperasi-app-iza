<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('periode_pinjaman', function (Blueprint $table) {
            $table->id('id_periode_pinjaman');
            $table->foreignId('id_pinjaman')->constrained('pinjaman', 'id_pinjaman')->cascadeOnUpdate();
            $table->unsignedSmallInteger('nomor_periode');
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai');
            $table->decimal('saldo_awal', 18, 2);
            $table->decimal('biaya_administrasi', 18, 2)->default(0);
            $table->string('status_biaya')->default('belum_ditagih');
            $table->decimal('saldo_akhir', 18, 2)->nullable();
            $table->string('status')->default('berjalan');
            $table->timestamps();
            $table->unique(['id_pinjaman', 'nomor_periode']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('periode_pinjaman');
    }
};
