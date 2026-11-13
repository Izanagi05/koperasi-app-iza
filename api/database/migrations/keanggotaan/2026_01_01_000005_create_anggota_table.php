<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('anggota', function (Blueprint $table) {
            $table->id('id_anggota');
            $table->foreignId('id_pengguna')->nullable()->unique()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->string('nomor_anggota')->unique();
           $table->string('nomor_register')->nullable()->unique();
            $table->string('nama_lengkap');
            $table->string('nik', 32)->unique();
            $table->string('foto_ktp')->nullable();
            $table->string('tempat_lahir')->nullable();
            $table->date('tanggal_lahir')->nullable();
            $table->string('jenis_kelamin', 30)->nullable();
            $table->text('alamat')->nullable();
            $table->string('nomor_telepon', 30)->nullable();
            $table->string('email')->nullable();
            $table->string('pekerjaan')->nullable();
            $table->string('nama_perusahaan')->nullable();
            $table->string('jabatan')->nullable();
            $table->text('alamat_pekerjaan')->nullable();
            $table->enum('status_keanggotaan', [
                // 'pending',
                'menunggu_verifikasi',
                'menunggu_revisi',
                'menunggu_sp',
                'aktif',
                'keluar'
            ])->default('menunggu_verifikasi');
            $table->timestamp('diaktifkan_pada')->nullable();
            $table->timestamp('dinonaktifkan_pada')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('anggota');
    }
};
