<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pembayaran_shu', function (Blueprint $table) {
            $table->id('id_pembayaran_shu');
            $table->foreignId('id_hasil_shu')->constrained('hasil_shu_penerima', 'id_hasil_shu')->cascadeOnUpdate();
            $table->decimal('nominal_pembayaran', 18, 2);
            $table->date('tanggal_pembayaran');
            $table->string('metode_pembayaran');
            $table->string('nomor_referensi')->nullable();
            $table->string('status')->default('menunggu');
            $table->foreignId('id_transaksi_keuangan')->nullable()->unique()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('dicatat_oleh')->constrained('users')->cascadeOnUpdate();
            $table->foreignId('diverifikasi_oleh')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pembayaran_shu');
    }
};
