<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('penyusutan_aset', function (Blueprint $table) {
            $table->id('id_penyusutan_aset');
            $table->foreignId('id_aset')->constrained('inventaris_aset', 'id_aset')->cascadeOnUpdate();
            $table->unsignedSmallInteger('tahun_buku');
            $table->decimal('beban_penyusutan', 18, 2);
            $table->decimal('akumulasi_akhir', 18, 2);
            $table->decimal('nilai_buku_akhir', 18, 2);
            $table->timestamps();
            $table->unique(['id_aset', 'tahun_buku']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('penyusutan_aset');
    }
};
