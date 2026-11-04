<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('komponen_skema_shu', function (Blueprint $table) {
            $table->id('id_komponen');
            $table->foreignId('id_skema_shu')->constrained('skema_shu', 'id_skema_shu')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_komponen_induk')->nullable()->constrained('komponen_skema_shu', 'id_komponen')->cascadeOnUpdate()->nullOnDelete();
            $table->string('kode_komponen');
            $table->string('nama_komponen');
            $table->decimal('persentase', 5, 2);
            $table->string('dasar_perhitungan');
            $table->string('jenis_penerima');
            $table->foreignId('id_peran')->nullable()->constrained('peran', 'id_peran')->cascadeOnUpdate()->nullOnDelete();
            $table->unsignedInteger('urutan')->default(0);
            $table->unique(['id_skema_shu', 'kode_komponen']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('komponen_skema_shu');
    }
};
