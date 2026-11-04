<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jenis_pinjaman', function (Blueprint $table) {
            $table->id('id_jenis_pinjaman');
            $table->string('nama');
            $table->decimal('minimal_pinjaman', 18, 2);
            $table->decimal('maksimal_pinjaman', 18, 2);
            $table->decimal('biaya_administrasi', 18, 2)->default(0);
            $table->unsignedSmallInteger('periode_biaya_bulan')->default(1);
            $table->string('status')->default('aktif');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jenis_pinjaman');
    }
};
