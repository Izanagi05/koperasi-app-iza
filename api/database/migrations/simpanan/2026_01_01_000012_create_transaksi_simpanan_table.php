<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transaksi_simpanan', function (Blueprint $table) {
            $table->id('id_transaksi_simpanan');
            $table->foreignId('id_simpanan')->constrained('simpanan', 'id_simpanan')->cascadeOnUpdate();
            $table->foreignId('id_anggota')->constrained('anggota', 'id_anggota')->cascadeOnUpdate();
            $table->decimal('nominal', 18, 2);
            $table->date('tanggal_pembayaran');
            $table->string('metode_pembayaran');
              $table->string('bukti_pembayaran')
                ->nullable();
            $table->string('periode', 7)->nullable();
            $table->enum('jenis_transaksi', ['setor', 'tarik'])->default('setor');
            $table->enum('status', ['menunggu', 'diterima', 'ditolak'])->default('menunggu');
            $table->foreignId('id_transaksi_keuangan')->nullable()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('dicatat_oleh')->nullable()->constrained('users')->cascadeOnUpdate();
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transaksi_simpanan');
    }
};
