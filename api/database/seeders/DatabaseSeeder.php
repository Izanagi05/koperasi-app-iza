<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            PeranDanHakAksesSeeder::class,
            UserSeeder::class,
            AnggotaSeeder::class,
            AkunKasBankSeeder::class,
            SimpananSeeder::class,
            PinjamanSeeder::class,
            UnitUsahaSeeder::class,
            AsetSeeder::class,
            ShuSeeder::class,
            ChartOfAccountsSeeder::class,
            KeuanganDanAkuntansiSeeder::class,
            CmsContentSeeder::class,
            PengaturanSistemSeeder::class,
        ]);

        BaseModularSeeder::syncAllSequences();
    }
}
