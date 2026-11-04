<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('peran_hak_akses', function (Blueprint $table) {
            $table->foreignId('id_peran')->constrained('peran', 'id_peran')->cascadeOnUpdate()->cascadeOnDelete();
            $table->foreignId('id_hak_akses')->constrained('hak_akses', 'id_hak_akses')->cascadeOnUpdate()->cascadeOnDelete();
            $table->primary(['id_peran', 'id_hak_akses']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('peran_hak_akses');
    }
};
