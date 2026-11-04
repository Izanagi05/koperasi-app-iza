<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hasil_shu_penerima', function (Blueprint $table) {
            $table->id('id_hasil_shu');
            $table->foreignId('id_periode_shu')->constrained('periode_shu', 'id_periode_shu')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_anggota')->nullable()->constrained('anggota', 'id_anggota')->cascadeOnUpdate()->nullOnDelete();
            $table->foreignId('id_pengguna')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->string('jenis_penerima');
            $table->string('nama_penerima_snapshot');
            $table->decimal('nominal_shu_bruto', 18, 2)->default(0);
            $table->decimal('potongan_pajak', 18, 2)->default(0);
            $table->decimal('potongan_lain', 18, 2)->default(0);
            $table->decimal('nominal_shu_bersih', 18, 2)->default(0);
            $table->decimal('total_dibayar', 18, 2)->default(0);
            $table->string('status_pembayaran')->default('belum');
            $table->timestamps();
            $table->unique(['id_periode_shu', 'id_anggota']);
            $table->unique(['id_periode_shu', 'id_pengguna']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hasil_shu_penerima');
    }
};
