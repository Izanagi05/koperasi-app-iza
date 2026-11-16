<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class KoperasiDemoSeeder extends Seeder
{
    /**
     * Run the database seeds.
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
            PengaturanSistemSeeder::class,
        ]);

        BaseModularSeeder::syncAllSequences();
    }
}
