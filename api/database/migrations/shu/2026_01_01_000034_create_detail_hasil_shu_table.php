<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detail_hasil_shu', function (Blueprint $table) {
            $table->id('id_detail_hasil');
            $table->foreignId('id_hasil_shu')->constrained('hasil_shu_penerima', 'id_hasil_shu')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_komponen')->constrained('komponen_skema_shu', 'id_komponen')->cascadeOnUpdate();
            $table->decimal('nilai_basis_penerima', 18, 2);
            $table->decimal('total_basis_komponen', 18, 2);
            $table->decimal('nominal_shu', 18, 2);
            $table->unique(['id_hasil_shu', 'id_komponen']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('detail_hasil_shu');
    }
};
