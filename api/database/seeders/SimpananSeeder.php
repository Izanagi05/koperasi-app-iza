<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class SimpananSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $users = DB::table('users')->pluck('id', 'email')->all();
        $bendaharaId = $users['bendahara@koperasi.test'] ?? 3;
        $ketuaId = $users['ketua@koperasi.test'] ?? 2;

        // Bersihkan transaksi_simpanan & rekening simpanan lama agar ID terurut bersih
        DB::table('transaksi_simpanan')->delete();
        DB::table('simpanan')->delete();

        // 1. Master Jenis Simpanan (Termasuk Jenis Simpanan Tambahan Dinamis: THR & QURBAN)
        $types = [
            [1, 'POKOK', 'Simpanan Pokok', 'Setoran modal dasar keanggotaan (Rp100.000 awal s.d. Rp1.000.000 penuh).', '1000000.00', '5000.00', true, false, true],
            [2, 'WAJIB', 'Simpanan Wajib', 'Setoran wajib rutin bulanan anggota aktif.', '50000.00', '10000.00', true, false, true],
            [3, 'SUKARELA', 'Simpanan Sukarela', 'Tabungan sukarela anggota yang dapat disetor dan ditarik sewaktu-waktu.', null, '5000.00', false, true, true],
            [4, 'THR', 'Simpanan Hari Raya (THR)', 'Simpanan terencana untuk kebutuhan menjelang Hari Raya.', '100000.00', '10000.00', false, true, true],
            [5, 'QURBAN', 'Simpanan Berjangka Qurban', 'Simpanan program ibadah Qurban tahunan anggota.', '200000.00', '10000.00', false, true, true],
        ];

        foreach ($types as [$id, $kode, $nama, $deskripsi, $nominal, $minSetor, $wajib, $bisaDitarik, $aktif]) {
            $this->putById('jenis_simpanan', 'id_jenis_simpanan', [
                'id_jenis_simpanan' => $id,
                'kode' => $kode,
                'nama' => $nama,
                'deskripsi' => $deskripsi,
                'nominal_standar' => $nominal,
                'minimal_setoran' => $minSetor,
                'wajib_dibayar' => $wajib,
                'bisa_ditarik' => $bisaDitarik,
                'status_aktif' => $aktif,
                'created_at' => '2023-01-01 08:00:00',
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        // 2. Rekening Simpanan untuk Anggota Aktif, Keluar, & Calon Anggota (menunggu_sp)
        $membersWithAccounts = array_merge(range(1, 12), [15], range(16, 26), [30, 31, 32]);
        $accountMap = []; // [memberId][typeId] = id_simpanan
        $simpananId = 1;

        foreach ($membersWithAccounts as $memberId) {
            $openYear = match (true) {
                $memberId <= 4 || ($memberId >= 15 && $memberId <= 19) => '2023-01-10',
                $memberId >= 5 && $memberId <= 8 => '2024-01-15',
                ($memberId >= 9 && $memberId <= 12) || ($memberId >= 20 && $memberId <= 21) => '2025-01-20',
                default => '2026-01-15',
            };

            // Calon anggota menunggu_sp (30, 31, 32) hanya punya rekening POKOK dulu
            $typeIds = $memberId >= 30 ? [1] : [1, 2, 3, 4, 5];

            foreach ($typeIds as $typeId) {
                $prefix = match ($typeId) {
                    1 => 'SP',
                    2 => 'SW',
                    3 => 'SS',
                    4 => 'STHR',
                    5 => 'SQB',
                    default => 'SMP',
                };
                $target = match ($typeId) {
                    1 => '1000000.00',
                    3 => '5000000.00',
                    4 => '1200000.00',
                    5 => '3500000.00',
                    default => null,
                };

                $this->putById('simpanan', 'id_simpanan', [
                    'id_simpanan' => $simpananId,
                    'id_anggota' => $memberId,
                    'id_jenis_simpanan' => $typeId,
                    'nomor_rekening_simpanan' => sprintf('%s-%04d-%02d', $prefix, $memberId, $typeId),
                    'target_simpanan' => $target,
                    'tanggal_dibuka' => $openYear,
                    'status' => $memberId === 15 ? 'tutup' : 'aktif',
                    'created_at' => $openYear . ' 09:00:00',
                    'updated_at' => self::UPDATED_AT,
                ]);

                $accountMap[$memberId][$typeId] = $simpananId;
                $simpananId++;
            }
        }

        // 3. Transaksi Simpanan Pokok (SP) — Variasi Level 3, Level 2, Level 1, & Menunggu Verifikasi
        $txId = 1;
        $addTx = function (array $data) use (&$txId) {
            $row = array_merge([
                'id_transaksi_simpanan' => $txId++,
                'bukti_pembayaran' => null,
                'periode' => null,
                'jenis_transaksi' => 'setor',
                'status' => 'diterima',
                'id_transaksi_keuangan' => null,
                'dicatat_oleh' => null,
                'catatan' => null,
                'created_at' => ($data['tanggal_pembayaran'] ?? '2026-01-10') . ' 10:00:00',
                'updated_at' => ($data['tanggal_pembayaran'] ?? '2026-01-10') . ' 10:00:00',
            ], $data);
            $this->putById('transaksi_simpanan', 'id_transaksi_simpanan', $row);
        };

        // 3a. Level 3 (SP Lunas Rp1.000.000): Anggota 1-10, 15, 16-19
        $level3Members = array_merge(range(1, 10), [15, 16, 17, 18, 19]);
        foreach ($level3Members as $mId) {
            $year = ($mId <= 4 || $mId >= 15) ? '2023' : ($mId <= 8 ? '2024' : '2025');
            $month = str_pad((string) (($mId % 9) + 1), 2, '0', STR_PAD_LEFT);
            // Sebagian lunas langsung 1jt, sebagian 2 tahap (100rb + 900rb)
            if ($mId % 3 === 0) {
                $addTx([
                    'id_simpanan' => $accountMap[$mId][1],
                    'id_anggota' => $mId,
                    'nominal' => '100000.00',
                    'tanggal_pembayaran' => "{$year}-{$month}-05",
                    'metode_pembayaran' => 'tunai',
                    'dicatat_oleh' => $bendaharaId,
                    'catatan' => 'Setoran awal Simpanan Pokok aktivasi anggota (Tahap 1).',
                ]);
                $addTx([
                    'id_simpanan' => $accountMap[$mId][1],
                    'id_anggota' => $mId,
                    'nominal' => '900000.00',
                    'tanggal_pembayaran' => "{$year}-{$month}-20",
                    'metode_pembayaran' => 'transfer',
                    'dicatat_oleh' => $bendaharaId,
                    'catatan' => 'Pelunasan penuh Simpanan Pokok menuju Level 3 (Rp1.000.000).',
                ]);
            } else {
                $addTx([
                    'id_simpanan' => $accountMap[$mId][1],
                    'id_anggota' => $mId,
                    'nominal' => '1000000.00',
                    'tanggal_pembayaran' => "{$year}-{$month}-10",
                    'metode_pembayaran' => $mId % 2 === 0 ? 'transfer' : 'tunai',
                    'dicatat_oleh' => $bendaharaId,
                    'catatan' => 'Setoran penuh Simpanan Pokok Rp1.000.000 (Level 3).',
                ]);
            }
        }

        // 3b. Level 2 (SP Rp500.000 - Rp750.000, Hak Pinjaman Terbuka): Anggota 11, 12, 20, 21
        $level2Config = [
            11 => [['100000.00', '2025-06-15', 'tunai'], ['400000.00', '2025-09-10', 'transfer']], // Total 500k + 200k menunggu
            12 => [['100000.00', '2025-08-25', 'QRIS'], ['500000.00', '2025-11-12', 'transfer']],  // Total 600k
            20 => [['250000.00', '2025-10-12', 'tunai'], ['500000.00', '2026-01-18', 'transfer']], // Total 750k
            21 => [['100000.00', '2025-11-05', 'tunai'], ['400000.00', '2026-02-14', 'QRIS']],     // Total 500k
        ];
        foreach ($level2Config as $mId => $installments) {
            foreach ($installments as $idx => [$nom, $date, $method]) {
                $addTx([
                    'id_simpanan' => $accountMap[$mId][1],
                    'id_anggota' => $mId,
                    'nominal' => $nom,
                    'tanggal_pembayaran' => $date,
                    'metode_pembayaran' => $method,
                    'dicatat_oleh' => $bendaharaId,
                    'catatan' => 'Angsuran Simpanan Pokok ke-' . ($idx + 1) . ' (Level 2).',
                ]);
            }
        }
        // Tambahan cicilan SP berstatus 'menunggu' untuk Anggota 11 (Simulasi Anti-Overpay: 1jt - (500k + 200k) = sisa 300k)
        $addTx([
            'id_simpanan' => $accountMap[11][1],
            'id_anggota' => 11,
            'nominal' => '200000.00',
            'tanggal_pembayaran' => '2026-10-18',
            'metode_pembayaran' => 'QRIS',
            'status' => 'menunggu',
            'bukti_pembayaran' => 'https://placehold.co/600x800/075D20/FFFFFF?text=Bukti+QRIS+Cicilan+SP+Rp200.000',
            'dicatat_oleh' => $users['anggota11@koperasi.test'] ?? null,
            'catatan' => 'Cicilan tambahan Simpanan Pokok via QRIS (menunggu verifikasi Bendahara).',
        ]);

        // 3c. Level 1 (SP Awal Rp100.000 - Rp300.000, Aktif Dasar): Anggota 22, 23, 24, 25, 26
        $level1Config = [
            22 => ['100000.00', '2026-01-14', 'tunai'],
            23 => ['200000.00', '2026-02-19', 'QRIS'],
            24 => ['300000.00', '2026-03-08', 'transfer'],
            25 => ['100000.00', '2026-04-21', 'tunai'],
            26 => ['150000.00', '2026-05-16', 'QRIS'],
        ];
        foreach ($level1Config as $mId => [$nom, $date, $method]) {
            $addTx([
                'id_simpanan' => $accountMap[$mId][1],
                'id_anggota' => $mId,
                'nominal' => $nom,
                'tanggal_pembayaran' => $date,
                'metode_pembayaran' => $method,
                'dicatat_oleh' => $bendaharaId,
                'catatan' => 'Setoran awal Simpanan Pokok aktivasi anggota (Level 1).',
            ]);
        }

        // 3d. Calon Anggota menunggu_sp (ID 30 & 31) yang sudah upload bukti SP Rp100.000 (status = 'menunggu')
        // Siap diklik "Terima" oleh Bendahara / Ketua di tabel Simpanan atau modal Keanggotaan!
        $addTx([
            'id_simpanan' => $accountMap[30][1],
            'id_anggota' => 30,
            'nominal' => '100000.00',
            'tanggal_pembayaran' => '2026-10-25',
            'metode_pembayaran' => 'QRIS',
            'status' => 'menunggu',
            'bukti_pembayaran' => 'https://placehold.co/600x800/09A46E/FFFFFF?text=Struk+QRIS+SP+Awal+Desi+Rp100.000',
            'dicatat_oleh' => $users['calon04@koperasi.test'] ?? null,
            'catatan' => 'Setoran awal Simpanan Pokok Rp100.000 calon anggota (Desi Anggraini) menunggu verifikasi Bendahara/Ketua.',
        ]);
        $addTx([
            'id_simpanan' => $accountMap[31][1],
            'id_anggota' => 31,
            'nominal' => '100000.00',
            'tanggal_pembayaran' => '2026-10-26',
            'metode_pembayaran' => 'transfer',
            'status' => 'menunggu',
            'bukti_pembayaran' => 'https://placehold.co/600x800/075D20/FFFFFF?text=Bukti+Transfer+SP+Awal+Rian+Rp100.000',
            'dicatat_oleh' => $users['calon05@koperasi.test'] ?? null,
            'catatan' => 'Setoran awal Simpanan Pokok Rp100.000 calon anggota (Rian Kurniawan) menunggu verifikasi Bendahara/Ketua.',
        ]);

        // 4. Transaksi Simpanan Wajib Lintas Tahun (2023, 2024, 2025, 2026)
        $yearlyPeriods = [
            '2023' => ['2023-03', '2023-06', '2023-09', '2023-12'],
            '2024' => ['2024-03', '2024-06', '2024-09', '2024-12'],
            '2025' => ['2025-02', '2025-05', '2025-08', '2025-11'],
            '2026' => ['2026-01', '2026-02', '2026-03', '2026-06', '2026-09', '2026-10'],
        ];

        $membersByYear = [
            '2023' => [1, 2, 3, 4, 15, 16, 17, 18, 19],
            '2024' => [1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17, 18, 19],
            '2025' => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 17, 18, 19, 20, 21],
            '2026' => array_merge(range(1, 12), range(16, 26)),
        ];

        foreach ($yearlyPeriods as $yr => $periods) {
            foreach ($periods as $period) {
                foreach ($membersByYear[$yr] as $mId) {
                    $status = 'diterima';
                    if ($period === '2026-10' && in_array($mId, [3, 7, 22], true)) {
                        $status = 'menunggu';
                    } elseif ($period === '2026-09' && in_array($mId, [6, 12], true)) {
                        $status = 'ditolak';
                    }

                    $day = str_pad((string) (($mId % 20) + 2), 2, '0', STR_PAD_LEFT);
                    $method = $mId % 3 === 0 ? 'QRIS' : ($mId % 2 === 0 ? 'transfer' : 'tunai');

                    $addTx([
                        'id_simpanan' => $accountMap[$mId][2],
                        'id_anggota' => $mId,
                        'nominal' => $yr === '2023' || $yr === '2024' ? '150000.00' : '50000.00',
                        'tanggal_pembayaran' => "{$period}-{$day}",
                        'metode_pembayaran' => $method,
                        'periode' => $period,
                        'jenis_transaksi' => 'setor',
                        'status' => $status,
                        'bukti_pembayaran' => $status === 'menunggu'
                            ? 'https://placehold.co/600x800/075D20/FFFFFF?text=Bukti+Simpanan+Wajib+' . $period
                            : null,
                        'dicatat_oleh' => $status === 'diterima' ? $bendaharaId : null,
                        'catatan' => match ($status) {
                            'menunggu' => "Pengajuan Simpanan Wajib periode {$period} menunggu verifikasi.",
                            'ditolak' => "Ditolak: Bukti transfer periode {$period} buram / nominal tidak sesuai.",
                            default => "Setoran Simpanan Wajib periode {$period}.",
                        },
                    ]);
                }
            }
        }

        // 5. Transaksi Simpanan Sukarela (Setor & Tarik) Lintas Tahun 2023-2026
        $sukarelaTransactions = [
            // [memberId, nominal, tanggal, metode, jenis_transaksi, status, catatan]
            [1, '500000.00', '2023-05-14', 'tunai', 'setor', 'diterima', 'Tabungan sukarela hasil panen padi 2023.'],
            [2, '750000.00', '2023-08-20', 'transfer', 'setor', 'diterima', 'Setoran simpanan sukarela tahun 2023.'],
            [16, '1000000.00', '2023-11-10', 'transfer', 'setor', 'diterima', 'Simpanan sukarela Ketua Koperasi 2023.'],
            [1, '200000.00', '2024-02-12', 'tunai', 'tarik', 'diterima', 'Penarikan sebagian simpanan sukarela untuk pupuk.'],
            [3, '600000.00', '2024-04-18', 'transfer', 'setor', 'diterima', 'Setoran simpanan sukarela semester 1 2024.'],
            [4, '850000.00', '2024-07-22', 'QRIS', 'setor', 'diterima', 'Setoran simpanan sukarela 2024.'],
            [5, '1200000.00', '2024-10-05', 'transfer', 'setor', 'diterima', 'Tabungan hasil usaha ternak 2024.'],
            [2, '250000.00', '2024-12-15', 'tunai', 'tarik', 'diterima', 'Penarikan simpanan sukarela akhir tahun 2024.'],
            [6, '900000.00', '2025-03-14', 'QRIS', 'setor', 'diterima', 'Setoran simpanan sukarela awal 2025.'],
            [7, '1500000.00', '2025-06-19', 'transfer', 'setor', 'diterima', 'Tabungan hasil tangkapan laut 2025.'],
            [8, '450000.00', '2025-09-08', 'tunai', 'setor', 'diterima', 'Setoran simpanan sukarela 2025.'],
            [5, '300000.00', '2025-11-21', 'transfer', 'tarik', 'diterima', 'Penarikan simpanan sukarela via transfer BRI.'],
            [9, '650000.00', '2026-02-11', 'QRIS', 'setor', 'diterima', 'Setoran simpanan sukarela 2026.'],
            [10, '800000.00', '2026-05-19', 'transfer', 'setor', 'diterima', 'Setoran simpanan sukarela 2026.'],
            [7, '400000.00', '2026-08-14', 'tunai', 'tarik', 'diterima', 'Penarikan tunai simpanan sukarela di kantor.'],
            [4, '350000.00', '2026-10-22', 'QRIS', 'setor', 'menunggu', 'Setoran simpanan sukarela via QRIS menunggu verifikasi.'],
        ];

        foreach ($sukarelaTransactions as [$mId, $nom, $date, $method, $kind, $st, $note]) {
            $addTx([
                'id_simpanan' => $accountMap[$mId][3],
                'id_anggota' => $mId,
                'nominal' => $nom,
                'tanggal_pembayaran' => $date,
                'metode_pembayaran' => $method,
                'jenis_transaksi' => $kind,
                'status' => $st,
                'bukti_pembayaran' => $st === 'menunggu'
                    ? 'https://placehold.co/600x800/075D20/FFFFFF?text=Bukti+Simpanan+Sukarela'
                    : null,
                'dicatat_oleh' => $st === 'diterima' ? $bendaharaId : null,
                'catatan' => $note,
            ]);
        }

        // 6. Transaksi Jenis Simpanan Dinamis Lainnya: Simpanan THR (4) & Simpanan Qurban (5) (2024-2026)
        $customTypeTransactions = [
            // [memberId, typeId, nominal, tanggal, metode, status, catatan]
            [1, 4, '300000.00', '2024-03-10', 'tunai', 'diterima', 'Setoran Simpanan Hari Raya (THR) 2024.'],
            [2, 4, '400000.00', '2024-03-12', 'transfer', 'diterima', 'Setoran Simpanan Hari Raya (THR) 2024.'],
            [3, 5, '600000.00', '2024-05-15', 'transfer', 'diterima', 'Setoran Simpanan Berjangka Qurban 2024.'],
            [1, 4, '500000.00', '2025-02-18', 'QRIS', 'diterima', 'Setoran Simpanan Hari Raya (THR) 2025.'],
            [4, 4, '400000.00', '2025-02-20', 'transfer', 'diterima', 'Setoran Simpanan Hari Raya (THR) 2025.'],
            [5, 5, '800000.00', '2025-04-25', 'tunai', 'diterima', 'Setoran Simpanan Berjangka Qurban 2025.'],
            [6, 5, '1000000.00', '2025-05-10', 'transfer', 'diterima', 'Setoran Simpanan Berjangka Qurban 2025.'],
            [2, 4, '300000.00', '2026-02-15', 'QRIS', 'diterima', 'Setoran Simpanan Hari Raya (THR) 2026.'],
            [8, 4, '200000.00', '2026-03-05', 'tunai', 'diterima', 'Setoran Simpanan Hari Raya (THR) 2026.'],
            [9, 5, '400000.00', '2026-04-12', 'transfer', 'diterima', 'Setoran Simpanan Berjangka Qurban 2026.'],
            [10, 5, '200000.00', '2026-10-24', 'QRIS', 'menunggu', 'Setoran Simpanan Qurban via QRIS menunggu verifikasi.'],
        ];

        foreach ($customTypeTransactions as [$mId, $typeId, $nom, $date, $method, $st, $note]) {
            $addTx([
                'id_simpanan' => $accountMap[$mId][$typeId],
                'id_anggota' => $mId,
                'nominal' => $nom,
                'tanggal_pembayaran' => $date,
                'metode_pembayaran' => $method,
                'jenis_transaksi' => 'setor',
                'status' => $st,
                'bukti_pembayaran' => $st === 'menunggu'
                    ? 'https://placehold.co/600x800/075D20/FFFFFF?text=Bukti+Simpanan+Qurban'
                    : null,
                'dicatat_oleh' => $st === 'diterima' ? $ketuaId : null,
                'catatan' => $note,
            ]);
        }
    }
}
