<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hak_akses', function (Blueprint $table) {
            $table->id('id_hak_akses');
            $table->string('kode')->unique();
            $table->string('nama');
            $table->string('modul');
            $table->string('aksi');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hak_akses');
    }
};
