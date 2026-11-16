<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class UnitUsahaSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $users = DB::table('users')->pluck('id', 'email')->all();
        $bendaharaId = $users['bendahara@koperasi.test'] ?? 3;
        $adminId = $users['admin@koperasi.test'] ?? 1;

        // Bersihkan detail terlebih dahulu agar re-run seeder bersih
        DB::table('detail_pembelian_barang')->delete();
        DB::table('detail_penjualan_barang')->delete();

        // 1. Kategori Barang
        $categories = [
            [1, 'Beras dan Pangan Pokok'],
            [2, 'Sembako'],
            [3, 'Minuman'],
            [4, 'Pertanian'],
            [5, 'Kebutuhan Rumah Tangga'],
        ];

        foreach ($categories as [$id, $name]) {
            $this->putById('kategori_barang', 'id_kategori_barang', [
                'id_kategori_barang' => $id,
                'nama' => $name,
            ]);
        }

        // 2. Data Barang (aktif & non-aktif untuk uji filter)
        $products = [
            1 => ['code' => 'BR-001', 'name' => 'Beras Premium 5 Kg', 'category' => 1, 'unit' => 'karung', 'sell' => 78000.00, 'cost' => 65000.00, 'stock' => 85.0, 'active' => true],
            2 => ['code' => 'BR-002', 'name' => 'Beras Medium 5 Kg', 'category' => 1, 'unit' => 'karung', 'sell' => 68000.00, 'cost' => 57000.00, 'stock' => 64.0, 'active' => true],
            3 => ['code' => 'SB-001', 'name' => 'Minyak Goreng 1 Liter', 'category' => 2, 'unit' => 'botol', 'sell' => 17000.00, 'cost' => 14500.00, 'stock' => 110.0, 'active' => true],
            4 => ['code' => 'SB-002', 'name' => 'Gula Pasir 1 Kg', 'category' => 2, 'unit' => 'pak', 'sell' => 16000.00, 'cost' => 13500.00, 'stock' => 72.0, 'active' => true],
            5 => ['code' => 'SB-003', 'name' => 'Telur Ayam Negeri', 'category' => 2, 'unit' => 'kg', 'sell' => 29000.00, 'cost' => 26000.00, 'stock' => 45.0, 'active' => true],
            6 => ['code' => 'SB-004', 'name' => 'Tepung Terigu 1 Kg', 'category' => 2, 'unit' => 'pak', 'sell' => 12500.00, 'cost' => 10000.00, 'stock' => 90.0, 'active' => true],
            7 => ['code' => 'MN-001', 'name' => 'Air Mineral 1 Dus', 'category' => 3, 'unit' => 'dus', 'sell' => 48000.00, 'cost' => 39000.00, 'stock' => 55.0, 'active' => true],
            8 => ['code' => 'PT-001', 'name' => 'Pupuk Organik 5 Kg', 'category' => 4, 'unit' => 'sak', 'sell' => 32000.00, 'cost' => 26000.00, 'stock' => 40.0, 'active' => true],
            9 => ['code' => 'RT-001', 'name' => 'Sabun Cuci Piring 800 ml', 'category' => 5, 'unit' => 'pouch', 'sell' => 14000.00, 'cost' => 11000.00, 'stock' => 60.0, 'active' => true],
            10 => ['code' => 'BR-099', 'name' => 'Beras Kemasan Lama 10 Kg (Discontinued)', 'category' => 1, 'unit' => 'karung', 'sell' => 140000.00, 'cost' => 122000.00, 'stock' => 0.0, 'active' => false],
        ];

        foreach ($products as $id => $product) {
            $this->putById('barang', 'id_barang', [
                'id_barang' => $id,
                'kode_barang' => $product['code'],
                'nama_barang' => $product['name'],
                'id_kategori_barang' => $product['category'],
                'satuan' => $product['unit'],
                'harga_jual_standar' => number_format($product['sell'], 2, '.', ''),
                'stok_saat_ini' => number_format($product['stock'], 3, '.', ''),
                'aktif' => $product['active'],
                'created_at' => '2023-01-10 08:00:00',
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        // 3. Pembelian Barang lintas tahun 2023 - 2026 & lintas status (selesai, draft, dibatalkan)
        $purchaseDefinitions = [
            // 2023
            1 => ['no' => 'BELI-2023-0001', 'date' => '2023-02-10', 'supplier' => 'CV Pangan Jaya', 'status' => 'selesai', 'lines' => [[1, 60], [2, 50], [3, 80]]],
            2 => ['no' => 'BELI-2023-0002', 'date' => '2023-07-18', 'supplier' => 'UD Sumber Rezeki', 'status' => 'selesai', 'lines' => [[4, 60], [5, 45], [6, 50]]],
            // 2024
            3 => ['no' => 'BELI-2024-0001', 'date' => '2024-03-12', 'supplier' => 'Distributor Mitra Tani', 'status' => 'selesai', 'lines' => [[7, 50], [8, 40], [1, 45]]],
            4 => ['no' => 'BELI-2024-0002', 'date' => '2024-09-22', 'supplier' => 'CV Pangan Jaya', 'status' => 'selesai', 'lines' => [[2, 50], [3, 70], [9, 60]]],
            // 2025
            5 => ['no' => 'BELI-2025-0001', 'date' => '2025-02-14', 'supplier' => 'UD Sumber Rezeki', 'status' => 'selesai', 'lines' => [[1, 55], [4, 50], [5, 40]]],
            6 => ['no' => 'BELI-2025-0002', 'date' => '2025-06-25', 'supplier' => 'Distributor Mitra Tani', 'status' => 'selesai', 'lines' => [[6, 60], [7, 45], [8, 35]]],
            7 => ['no' => 'BELI-2025-0003', 'date' => '2025-11-08', 'supplier' => 'CV Pangan Jaya', 'status' => 'dibatalkan', 'lines' => [[1, 20], [3, 30]]],
            // 2026
            8 => ['no' => 'BELI-2026-0001', 'date' => '2026-01-20', 'supplier' => 'CV Pangan Jaya', 'status' => 'selesai', 'lines' => [[1, 50], [2, 40], [3, 60]]],
            9 => ['no' => 'BELI-2026-0002', 'date' => '2026-04-15', 'supplier' => 'UD Sumber Rezeki', 'status' => 'selesai', 'lines' => [[4, 45], [5, 35], [9, 50]]],
            10 => ['no' => 'BELI-2026-0003', 'date' => '2026-08-19', 'supplier' => 'Distributor Mitra Tani', 'status' => 'selesai', 'lines' => [[6, 50], [7, 30], [8, 30]]],
            11 => ['no' => 'BELI-2026-0004', 'date' => '2026-10-28', 'supplier' => 'CV Pangan Jaya', 'status' => 'draft', 'lines' => [[1, 35], [4, 40]]],
        ];

        $detailPurchaseId = 1;
        foreach ($purchaseDefinitions as $purchaseId => $def) {
            $total = 0.0;
            foreach ($def['lines'] as [$productId, $quantity]) {
                $total += $quantity * $products[$productId]['cost'];
            }

            $this->putById('pembelian_barang', 'id_pembelian_barang', [
                'id_pembelian_barang' => $purchaseId,
                'nomor_pembelian' => $def['no'],
                'tanggal_pembelian' => $def['date'],
                'nama_pemasok' => $def['supplier'],
                'total_pembelian' => number_format($total, 2, '.', ''),
                'status' => $def['status'],
                'id_transaksi_keuangan' => null,
                'dicatat_oleh' => $purchaseId % 2 === 0 ? $bendaharaId : $adminId,
                'created_at' => $def['date'] . ' 09:00:00',
                'updated_at' => $def['date'] . ' 09:30:00',
            ]);

            foreach ($def['lines'] as [$productId, $quantity]) {
                $cost = $products[$productId]['cost'];
                $subtotal = $quantity * $cost;

                $this->putById('detail_pembelian_barang', 'id_detail_pembelian', [
                    'id_detail_pembelian' => $detailPurchaseId++,
                    'id_pembelian_barang' => $purchaseId,
                    'id_barang' => $productId,
                    'kuantitas' => number_format($quantity, 3, '.', ''),
                    'harga_satuan' => number_format($cost, 2, '.', ''),
                    'subtotal' => number_format($subtotal, 2, '.', ''),
                ]);
            }
        }

        // 4. Penjualan Barang lintas tahun 2023 - 2026 & lintas status (selesai, draft, dibatalkan)
        $saleDefinitions = [
            // 2023
            1 => ['no' => 'JUAL-2023-0001', 'date' => '2023-03-14', 'member' => 1, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 4], [3, 6], [4, 5]]],
            2 => ['no' => 'JUAL-2023-0002', 'date' => '2023-06-20', 'member' => 2, 'buyer' => null, 'status' => 'selesai', 'lines' => [[2, 5], [5, 4], [6, 5]]],
            3 => ['no' => 'JUAL-2023-0003', 'date' => '2023-10-11', 'member' => null, 'buyer' => 'Warung Berkah Warga', 'status' => 'selesai', 'lines' => [[1, 6], [3, 10]]],
            // 2024
            4 => ['no' => 'JUAL-2024-0001', 'date' => '2024-02-18', 'member' => 1, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 5], [7, 4], [8, 3]]],
            5 => ['no' => 'JUAL-2024-0002', 'date' => '2024-05-22', 'member' => 4, 'buyer' => null, 'status' => 'selesai', 'lines' => [[2, 4], [3, 8], [9, 6]]],
            6 => ['no' => 'JUAL-2024-0003', 'date' => '2024-08-19', 'member' => 5, 'buyer' => null, 'status' => 'selesai', 'lines' => [[4, 6], [5, 5], [6, 6]]],
            7 => ['no' => 'JUAL-2024-0004', 'date' => '2024-11-25', 'member' => 6, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 4], [8, 5]]],
            // 2025 (dipakai juga sebagai dasar transaksi pembelian SHU 2025)
            8 => ['no' => 'JUAL-2025-0001', 'date' => '2025-01-25', 'member' => 1, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 6], [3, 8], [4, 6]]],
            9 => ['no' => 'JUAL-2025-0002', 'date' => '2025-03-17', 'member' => 2, 'buyer' => null, 'status' => 'selesai', 'lines' => [[2, 5], [5, 5], [7, 4]]],
            10 => ['no' => 'JUAL-2025-0003', 'date' => '2025-05-12', 'member' => 3, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 4], [6, 8], [9, 5]]],
            11 => ['no' => 'JUAL-2025-0004', 'date' => '2025-07-09', 'member' => 7, 'buyer' => null, 'status' => 'selesai', 'lines' => [[2, 4], [3, 6], [8, 4]]],
            12 => ['no' => 'JUAL-2025-0005', 'date' => '2025-09-14', 'member' => 8, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 5], [4, 5], [5, 4]]],
            13 => ['no' => 'JUAL-2025-0006', 'date' => '2025-11-20', 'member' => null, 'buyer' => 'Kantin Desa Mandiri', 'status' => 'selesai', 'lines' => [[7, 8], [3, 10]]],
            14 => ['no' => 'JUAL-2025-0007', 'date' => '2025-12-05', 'member' => 9, 'buyer' => null, 'status' => 'dibatalkan', 'lines' => [[1, 2], [2, 2]]],
            // 2026
            15 => ['no' => 'JUAL-2026-0001', 'date' => '2026-02-11', 'member' => 1, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 4], [3, 5], [9, 4]]],
            16 => ['no' => 'JUAL-2026-0002', 'date' => '2026-04-08', 'member' => 2, 'buyer' => null, 'status' => 'selesai', 'lines' => [[2, 4], [4, 4], [6, 5]]],
            17 => ['no' => 'JUAL-2026-0003', 'date' => '2026-06-19', 'member' => 10, 'buyer' => null, 'status' => 'selesai', 'lines' => [[1, 3], [5, 4], [7, 3]]],
            18 => ['no' => 'JUAL-2026-0004', 'date' => '2026-08-23', 'member' => 11, 'buyer' => null, 'status' => 'selesai', 'lines' => [[8, 5], [3, 6]]],
            19 => ['no' => 'JUAL-2026-0005', 'date' => '2026-09-30', 'member' => null, 'buyer' => 'Toko Sari Makmur', 'status' => 'selesai', 'lines' => [[1, 5], [2, 5], [7, 5]]],
            20 => ['no' => 'JUAL-2026-0006', 'date' => '2026-10-29', 'member' => 12, 'buyer' => null, 'status' => 'draft', 'lines' => [[1, 2], [4, 3]]],
        ];

        $detailSalesId = 1;
        foreach ($saleDefinitions as $saleId => $definition) {
            $total = 0.0;
            foreach ($definition['lines'] as [$productId, $quantity]) {
                $total += $quantity * $products[$productId]['sell'];
            }

            $this->putById('penjualan_barang', 'id_penjualan_barang', [
                'id_penjualan_barang' => $saleId,
                'nomor_penjualan' => $definition['no'],
                'tanggal_penjualan' => $definition['date'],
                'id_anggota' => $definition['member'],
                'nama_pembeli' => $definition['buyer'],
                'total_penjualan' => number_format($total, 2, '.', ''),
                'status' => $definition['status'],
                'id_transaksi_keuangan' => null,
                'dicatat_oleh' => $bendaharaId,
                'created_at' => $definition['date'] . ' 13:00:00',
                'updated_at' => $definition['date'] . ' 13:30:00',
            ]);

            foreach ($definition['lines'] as [$productId, $quantity]) {
                $product = $products[$productId];
                $sell = $product['sell'];
                $cost = $product['cost'];
                $subtotalSales = $quantity * $sell;
                $subtotalHpp = $quantity * $cost;

                $this->putById('detail_penjualan_barang', 'id_detail_penjualan', [
                    'id_detail_penjualan' => $detailSalesId++,
                    'id_penjualan_barang' => $saleId,
                    'id_barang' => $productId,
                    'kuantitas' => number_format($quantity, 3, '.', ''),
                    'harga_jual_satuan' => number_format($sell, 2, '.', ''),
                    'biaya_perolehan_satuan' => number_format($cost, 2, '.', ''),
                    'subtotal_penjualan' => number_format($subtotalSales, 2, '.', ''),
                    'subtotal_hpp' => number_format($subtotalHpp, 2, '.', ''),
                ]);
            }
        }
    }
}
