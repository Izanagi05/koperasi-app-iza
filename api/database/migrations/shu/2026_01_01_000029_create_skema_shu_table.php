<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('skema_shu', function (Blueprint $table) {
            $table->id('id_skema_shu');
            $table->string('nama_skema');
            $table->unsignedSmallInteger('tahun_buku');
            $table->unsignedSmallInteger('versi')->default(1);
            $table->string('status')->default('draft');
            $table->foreignId('dibuat_oleh')->constrained('users')->cascadeOnUpdate();
            $table->foreignId('disetujui_oleh')->nullable()->constrained('users')->cascadeOnUpdate()->nullOnDelete();
            $table->timestamp('disetujui_pada')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('skema_shu');
    }
};
