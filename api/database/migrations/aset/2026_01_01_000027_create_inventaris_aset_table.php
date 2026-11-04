<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventaris_aset', function (Blueprint $table) {
            $table->id('id_aset');
            $table->string('kode_aset')->unique();
            $table->string('nama_aset');
            $table->date('tanggal_perolehan');
            $table->unsignedInteger('jumlah_unit')->default(1);
            $table->decimal('harga_satuan', 18, 2);
            $table->decimal('nilai_perolehan', 18, 2);
            $table->unsignedSmallInteger('umur_manfaat_tahun');
            $table->decimal('akumulasi_penyusutan_awal', 18, 2)->default(0);
            $table->string('status')->default('aktif');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inventaris_aset');
    }
};
