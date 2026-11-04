<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('simpanan', function (Blueprint $table) {
            $table->id('id_simpanan');
            $table->foreignId('id_anggota')->constrained('anggota', 'id_anggota')->cascadeOnUpdate();
            $table->foreignId('id_jenis_simpanan')->constrained('jenis_simpanan', 'id_jenis_simpanan')->cascadeOnUpdate();
            $table->string('nomor_rekening_simpanan')->unique();
            $table->decimal('target_simpanan', 18, 2)->nullable();
            $table->date('tanggal_dibuka')->nullable();
            $table->string('status')->default('aktif');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('simpanan');
    }
};
