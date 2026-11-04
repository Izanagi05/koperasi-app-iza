<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hasil_alokasi_shu', function (Blueprint $table) {
            $table->id('id_hasil_alokasi');
            $table->foreignId('id_periode_shu')->constrained('periode_shu', 'id_periode_shu')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_komponen')->constrained('komponen_skema_shu', 'id_komponen')->cascadeOnUpdate();
            $table->decimal('persentase_snapshot', 5, 2);
            $table->decimal('dasar_alokasi', 18, 2);
            $table->decimal('nominal_alokasi', 18, 2);
            $table->unique(['id_periode_shu', 'id_komponen']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hasil_alokasi_shu');
    }
};
