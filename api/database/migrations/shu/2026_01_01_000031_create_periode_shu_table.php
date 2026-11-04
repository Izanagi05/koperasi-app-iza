<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('periode_shu', function (Blueprint $table) {
            $table->id('id_periode_shu');
            $table->unsignedSmallInteger('tahun_buku')->unique();
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai');
            $table->foreignId('id_skema_shu')->constrained('skema_shu', 'id_skema_shu')->cascadeOnUpdate();
            $table->decimal('total_pendapatan', 18, 2)->default(0);
            $table->decimal('total_beban', 18, 2)->default(0);
            $table->decimal('shu_sebelum_pajak', 18, 2)->default(0);
            $table->decimal('pajak_penghasilan', 18, 2)->default(0);
            $table->decimal('shu_setelah_pajak', 18, 2)->default(0);
            $table->string('status')->default('persiapan');
            $table->date('tanggal_rapat')->nullable();
            $table->string('nomor_keputusan')->nullable();
            $table->foreignId('dihitung_oleh')->constrained('users')->cascadeOnUpdate();
            $table->foreignId('disetujui_oleh')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->timestamp('disetujui_pada')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('periode_shu');
    }
};
