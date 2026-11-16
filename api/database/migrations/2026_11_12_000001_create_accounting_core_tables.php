<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('periode_akuntansi', function (Blueprint $table) {
            $table->id();
            $table->string('nama');
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai');
            $table->string('status', 20)->default('OPEN');
            $table->foreignId('ditutup_oleh')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('ditutup_pada')->nullable();
            $table->timestamps();
            $table->index(['tanggal_mulai', 'tanggal_selesai']);
            $table->index('status');
        });

        Schema::create('akun_akuntansi', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 40)->unique();
            $table->string('nama');
            $table->string('jenis', 20);
            $table->string('kelompok_akun')->default('Umum');
            $table->foreignId('id_induk_akun')->nullable()->constrained('akun_akuntansi')->restrictOnDelete();
            $table->string('posisi_laporan', 30)->default('RELATED');
            $table->string('saldo_normal', 10);
            $table->boolean('aktif')->default(true);
            $table->timestamps();
            $table->index(['jenis', 'aktif']);
            $table->index('posisi_laporan');
        });

        Schema::create('jurnal_umum', function (Blueprint $table) {
            $table->id();
            $table->string('nomor', 60)->unique();
            $table->foreignId('id_periode_akuntansi')->constrained('periode_akuntansi')->restrictOnDelete();
            $table->date('tanggal');
            $table->string('jenis', 30)->default('TRANSACTION');
            $table->text('keterangan');
            $table->foreignId('id_transaksi_keuangan')->nullable()->unique()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->restrictOnDelete();
            $table->string('status', 20)->default('DRAFT');
            $table->foreignId('dibuat_oleh')->constrained('users')->restrictOnDelete();
            $table->foreignId('diposting_oleh')->nullable()->constrained('users')->restrictOnDelete();
            $table->foreignId('dibatalkan_oleh')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('diposting_pada')->nullable();
            $table->timestamp('dibatalkan_pada')->nullable();
            $table->text('alasan_pembatalan')->nullable();
            $table->foreignId('id_pembalik_dari')->nullable()->unique()->constrained('jurnal_umum')->restrictOnDelete();
            $table->timestamps();
            $table->index(['tanggal', 'status']);
            $table->index(['id_periode_akuntansi', 'status']);
        });

        Schema::create('detail_jurnal_umum', function (Blueprint $table) {
            $table->id();
            $table->foreignId('id_jurnal_umum')->constrained('jurnal_umum')->restrictOnDelete();
            $table->foreignId('id_akun_akuntansi')->constrained('akun_akuntansi')->restrictOnDelete();
            $table->text('keterangan')->nullable();
            $table->decimal('debit', 18, 2)->default(0);
            $table->decimal('kredit', 18, 2)->default(0);
            $table->unsignedBigInteger('id_anggota')->nullable()->index();
            $table->unsignedBigInteger('id_pinjaman')->nullable()->index();
            $table->unsignedBigInteger('id_barang')->nullable()->index();
            $table->unsignedBigInteger('id_aset')->nullable()->index();
            $table->timestamps();
            $table->index(['id_akun_akuntansi', 'id_jurnal_umum']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_jurnal_umum');
        Schema::dropIfExists('jurnal_umum');
        Schema::dropIfExists('akun_akuntansi');
        Schema::dropIfExists('periode_akuntansi');
    }
};
