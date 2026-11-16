<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class AsetSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        DB::table('penyusutan_aset')->delete();

        $assets = [
            1 => ['AST-2023-01', 'Laptop Administrasi ThinkPad (3 Unit)', '2023-01-15', 3, '8000000.00', '24000000.00', 4, '0.00', 'aktif'],
            2 => ['AST-2023-02', 'Printer & Scanner Multifungsi (2 Unit)', '2023-03-10', 2, '3000000.00', '6000000.00', 5, '0.00', 'aktif'],
            3 => ['AST-2023-03', 'Kipas Angin Dinding Lama', '2023-04-05', 2, '600000.00', '1200000.00', 3, '0.00', 'dihapusbukukan'],
            4 => ['AST-2024-01', 'Rak Gudang Besi Heavy Duty (8 Set)', '2024-01-20', 8, '750000.00', '6000000.00', 8, '0.00', 'aktif'],
            5 => ['AST-2024-02', 'Timbangan Digital Duduk 150 Kg (2 Unit)', '2024-03-05', 2, '1250000.00', '2500000.00', 5, '0.00', 'aktif'],
            6 => ['AST-2024-03', 'Mesin Kasir POS Lama', '2024-06-12', 1, '3500000.00', '3500000.00', 5, '0.00', 'rusak'],
            7 => ['AST-2025-01', 'Motor Operasional Koperasi', '2025-02-12', 1, '22000000.00', '22000000.00', 8, '0.00', 'aktif'],
            8 => ['AST-2025-02', 'Brankas Besi Tahan Api Kantor', '2025-05-18', 1, '6000000.00', '6000000.00', 10, '0.00', 'aktif'],
            9 => ['AST-2026-01', 'Mesin Sealer Kemasan Otomatis', '2026-02-14', 1, '4500000.00', '4500000.00', 5, '0.00', 'aktif'],
            10 => ['AST-2026-02', 'AC Split Ruang Pelayanan 1.5 PK', '2026-06-20', 1, '5000000.00', '5000000.00', 5, '0.00', 'aktif'],
        ];

        foreach ($assets as $id => [$code, $name, $date, $units, $price, $value, $life, $accumulated, $status]) {
            $this->putById('inventaris_aset', 'id_aset', [
                'id_aset' => $id,
                'kode_aset' => $code,
                'nama_aset' => $name,
                'tanggal_perolehan' => $date,
                'jumlah_unit' => $units,
                'harga_satuan' => $price,
                'nilai_perolehan' => $value,
                'umur_manfaat_tahun' => $life,
                'akumulasi_penyusutan_awal' => $accumulated,
                'status' => $status,
                'created_at' => $date . ' 09:00:00',
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        // Penyusutan lintas tahun buku 2023, 2024, 2025, 2026
        $depreciations = [
            // Tahun Buku 2023
            [1, 1, 2023, '6000000.00', '6000000.00', '18000000.00'],
            [2, 2, 2023, '1200000.00', '1200000.00', '4800000.00'],
            [3, 3, 2023, '400000.00', '400000.00', '800000.00'],
            // Tahun Buku 2024
            [4, 1, 2024, '6000000.00', '12000000.00', '12000000.00'],
            [5, 2, 2024, '1200000.00', '2400000.00', '3600000.00'],
            [6, 3, 2024, '400000.00', '800000.00', '400000.00'],
            [7, 4, 2024, '750000.00', '750000.00', '5250000.00'],
            [8, 5, 2024, '500000.00', '500000.00', '2000000.00'],
            [9, 6, 2024, '700000.00', '700000.00', '2800000.00'],
            // Tahun Buku 2025
            [10, 1, 2025, '6000000.00', '18000000.00', '6000000.00'],
            [11, 2, 2025, '1200000.00', '3600000.00', '2400000.00'],
            [12, 3, 2025, '400000.00', '1200000.00', '0.00'],
            [13, 4, 2025, '750000.00', '1500000.00', '4500000.00'],
            [14, 5, 2025, '500000.00', '1000000.00', '1500000.00'],
            [15, 6, 2025, '700000.00', '1400000.00', '2100000.00'],
            [16, 7, 2025, '2750000.00', '2750000.00', '19250000.00'],
            [17, 8, 2025, '600000.00', '600000.00', '5400000.00'],
            // Tahun Buku 2026
            [18, 1, 2026, '6000000.00', '24000000.00', '0.00'],
            [19, 2, 2026, '1200000.00', '4800000.00', '1200000.00'],
            [20, 4, 2026, '750000.00', '2250000.00', '3750000.00'],
            [21, 5, 2026, '500000.00', '1500000.00', '1000000.00'],
            [22, 7, 2026, '2750000.00', '5500000.00', '16500000.00'],
            [23, 8, 2026, '600000.00', '1200000.00', '4800000.00'],
            [24, 9, 2026, '900000.00', '900000.00', '3600000.00'],
            [25, 10, 2026, '1000000.00', '1000000.00', '4000000.00'],
        ];

        foreach ($depreciations as [$id, $assetId, $year, $expense, $accumulated, $bookValue]) {
            $this->putById('penyusutan_aset', 'id_penyusutan_aset', [
                'id_penyusutan_aset' => $id,
                'id_aset' => $assetId,
                'tahun_buku' => $year,
                'beban_penyusutan' => $expense,
                'akumulasi_akhir' => $accumulated,
                'nilai_buku_akhir' => $bookValue,
                'created_at' => "{$year}-12-31 16:00:00",
                'updated_at' => "{$year}-12-31 16:00:00",
            ]);
        }
    }
}
