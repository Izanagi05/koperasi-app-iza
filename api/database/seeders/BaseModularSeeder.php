<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

abstract class BaseModularSeeder extends Seeder
{
    public const CREATED_AT = '2026-01-01 08:00:00';
    public const UPDATED_AT = '2026-01-01 08:00:00';

    protected function put(string $table, array $keys, array $row): void
    {
        $lookup = [];
        foreach ($keys as $key) {
            $lookup[$key] = $row[$key];
        }
        $values = array_diff_key($row, $lookup);

        DB::table($table)->updateOrInsert($lookup, $values);
    }

    protected function putById(string $table, string $primaryKey, array $row): void
    {
        $this->put($table, [$primaryKey], $row);
    }

    public static function syncAllSequences(): void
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

            DB::statement("
                SELECT setval(
                    pg_get_serial_sequence('\"{$table}\"', '{$column}'),
                    COALESCE((SELECT MAX(\"{$column}\") FROM \"{$table}\"), 1),
                    EXISTS (SELECT 1 FROM \"{$table}\")
                )
            ");
        }
    }
}
