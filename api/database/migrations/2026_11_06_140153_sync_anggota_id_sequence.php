<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("
                SELECT setval(
                    pg_get_serial_sequence('anggota', 'id_anggota'),
                    COALESCE((SELECT MAX(id_anggota) FROM anggota), 1),
                    (SELECT COUNT(*) > 0 FROM anggota)
                );
            ");
        }
    }

    public function down(): void
    {
        // Tidak perlu rollback sequence.
    }
};