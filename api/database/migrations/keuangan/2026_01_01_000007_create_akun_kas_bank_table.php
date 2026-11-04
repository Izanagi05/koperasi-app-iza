<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('akun_kas_bank', function (Blueprint $table) {
            $table->id('id_akun_kas_bank');
            $table->string('kode')->unique();
            $table->string('nama');
            $table->string('jenis');
            $table->string('nomor_rekening')->nullable();
            $table->decimal('saldo_awal', 18, 2)->default(0);
            $table->date('tanggal_saldo_awal')->nullable();
            $table->boolean('aktif')->default(true);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('akun_kas_bank');
    }
};
