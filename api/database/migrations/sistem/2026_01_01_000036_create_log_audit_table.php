<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('log_audit', function (Blueprint $table) {
            $table->id('id_log_audit');
            $table->foreignId('id_pengguna')->constrained('users')->cascadeOnUpdate();
            $table->foreignId('id_peran')->constrained('peran', 'id_peran')->cascadeOnUpdate();
            $table->string('aksi');
            $table->string('modul');
            $table->string('nama_tabel');
            $table->string('id_data', 100)->nullable();
            $table->text('deskripsi')->nullable();
            $table->json('data_sebelumnya')->nullable();
            $table->json('data_sesudahnya')->nullable();
            $table->string('alamat_ip', 45)->nullable();
            $table->text('agen_pengguna')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('log_audit');
    }
};
