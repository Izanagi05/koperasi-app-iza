<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Menyelaraskan seluruh sequence PostgreSQL dengan MAX(id) pada setiap tabel.
     */
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $columns = DB::select("
            SELECT table_name, column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND column_default LIKE 'nextval%'
        ");

        foreach ($columns as $c) {
            $table = $c->table_name;
            $column = $c->column_name;

            if (!Schema::hasTable($table) || !Schema::hasColumn($table, $column)) {
                continue;
            }

            $seq = DB::selectOne("SELECT pg_get_serial_sequence('\"{$table}\"', '{$column}') AS seq")->seq ?? null;
            if (!$seq) {
                continue;
            }

            DB::statement("
                SELECT setval(
                    '{$seq}',
                    COALESCE((SELECT MAX(\"{$column}\") FROM \"{$table}\"), 1),
                    EXISTS (SELECT 1 FROM \"{$table}\")
                )
            ");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // No down migration needed for sequence sync
    }
};
