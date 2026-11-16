<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class ShuSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $users = DB::table('users')->pluck('id', 'email')->all();
        $members = DB::table('anggota')->pluck('nama_lengkap', 'id_anggota')->all();

        $sekretarisId = $users['sekretaris@koperasi.test'] ?? 4;
        $ketuaId = $users['ketua@koperasi.test'] ?? 2;
        $bendaharaId = $users['bendahara@koperasi.test'] ?? 3;
        $pengawasId = $users['pengawas@koperasi.test'] ?? 5;
        $adminId = $users['admin@koperasi.test'] ?? 1;

        // Bersihkan data SHU turunan sebelumnya agar tidak bentrok dengan unique constraint
        DB::table('pembayaran_shu')->delete();
        DB::table('detail_hasil_shu')->delete();
        DB::table('hasil_shu_penerima')->delete();
        DB::table('hasil_alokasi_shu')->delete();
        DB::table('periode_shu')->delete();
        DB::table('komponen_skema_shu')->delete();
        DB::table('skema_shu')->delete();

        // Definisi 3 Tahun Buku SHU (2025 = ID 1, 2024 = ID 2, 2026 = ID 3)
        $years = [
            1 => [
                'year' => 2025,
                'schema_name' => 'Skema SHU AD/ART Notaris Tahun Buku 2025',
                'schema_status' => 'disetujui',
                'approved_at' => '2026-02-15 10:00:00',
                'period_status' => 'selesai',
                'pendapatan' => 485000000.00,
                'beban' => 125000000.00,
                'sebelum_pajak' => 360000000.00,
                'pajak' => 18000000.00,
                'setelah_pajak' => 342000000.00,
                'tanggal_rapat' => '2026-02-10',
                'nomor_keputusan' => 'RAT-2026-001',
                'members' => array_merge(range(1, 12), range(16, 19)),
            ],
            2 => [
                'year' => 2024,
                'schema_name' => 'Skema SHU AD/ART Notaris Tahun Buku 2024',
                'schema_status' => 'disetujui',
                'approved_at' => '2025-02-12 10:00:00',
                'period_status' => 'selesai',
                'pendapatan' => 330000000.00,
                'beban' => 90000000.00,
                'sebelum_pajak' => 240000000.00,
                'pajak' => 12000000.00,
                'setelah_pajak' => 228000000.00,
                'tanggal_rapat' => '2025-02-08',
                'nomor_keputusan' => 'RAT-2025-001',
                'members' => [1, 2, 3, 4, 5, 6, 15, 16, 17, 18, 19],
            ],
            3 => [
                'year' => 2026,
                'schema_name' => 'Skema SHU AD/ART Notaris Tahun Buku 2026 (Berjalan)',
                'schema_status' => 'disetujui',
                'approved_at' => '2026-01-20 09:00:00',
                'period_status' => 'dihitung',
                'pendapatan' => 410000000.00,
                'beban' => 110000000.00,
                'sebelum_pajak' => 300000000.00,
                'pajak' => 15000000.00,
                'setelah_pajak' => 285000000.00,
                'tanggal_rapat' => null,
                'nomor_keputusan' => null,
                'members' => array_merge(range(1, 12), range(16, 26)),
            ],
        ];

        $allocationId = 1;
        $recipientId = 1;
        $detailId = 1;
        $paymentId = 1;

        foreach ($years as $periodId => $cfg) {
            $year = $cfg['year'];
            $baseCompId = ($periodId - 1) * 12; // 0, 12, 24

            // 1. Skema SHU
            $this->putById('skema_shu', 'id_skema_shu', [
                'id_skema_shu' => $periodId,
                'nama_skema' => $cfg['schema_name'],
                'tahun_buku' => $year,
                'versi' => 1,
                'status' => $cfg['schema_status'],
                'dibuat_oleh' => $sekretarisId,
                'disetujui_oleh' => $ketuaId,
                'disetujui_pada' => $cfg['approved_at'],
                'created_at' => "{$year}-01-15 08:00:00",
                'updated_at' => $cfg['approved_at'],
            ]);

            // Komponen Skema SHU Sesuai Akta Notaris (Total 100%):
            // Cadangan 20%, Anggota 50% (50% simpanan + 25% pinjaman + 25% pembelian),
            // Pengurus & Pengawas 15%, Karyawan 5%, Sosial 5%, Pendidikan 2.5%, Pembangunan Wilker 2.5%
            $components = [
                [1, null, 'CADANGAN', 'Dana Cadangan', '20.00', 'tetap', 'dana', null, 1],
                [2, null, 'ANGGOTA', 'Jasa Anggota', '50.00', 'tetap', 'anggota', null, 2],
                [3, null, 'PENGURUS_PENGAWAS', 'Bagian Pengurus dan Pengawas', '15.00', 'per_peran', 'pengurus_pengawas', null, 3],
                [4, null, 'KARYAWAN', 'Bagian Karyawan', '5.00', 'tetap', 'karyawan', null, 4],
                [5, null, 'SOSIAL', 'Dana Sosial', '5.00', 'tetap', 'dana', null, 5],
                [6, null, 'PENDIDIKAN', 'Dana Pendidikan', '2.50', 'tetap', 'dana', null, 6],
                [7, null, 'PEMBANGUNAN', 'Dana Pembangunan Wilayah Kerja', '2.50', 'tetap', 'dana', null, 7],
                [8, 2, 'ANGGOTA_SIMPANAN', 'Jasa Simpanan (Modal)', '50.00', 'simpanan', 'anggota', null, 1],
                [9, 2, 'ANGGOTA_PINJAMAN', 'Jasa Pinjaman Anggota', '25.00', 'jasa_pinjaman', 'anggota', null, 2],
                [10, 2, 'ANGGOTA_PEMBELIAN', 'Jasa Transaksi Pembelian', '25.00', 'pembelian', 'anggota', null, 3],
                [11, 3, 'PENGURUS', 'Bagian Pengurus', '66.67', 'per_peran', 'pengurus', 4, 1],
                [12, 3, 'PENGAWAS', 'Bagian Pengawas', '33.33', 'per_peran', 'pengawas', 7, 2],
            ];

            foreach ($components as [$offset, $parentOffset, $code, $name, $percentage, $basis, $receiverType, $roleId, $order]) {
                $this->putById('komponen_skema_shu', 'id_komponen', [
                    'id_komponen' => $baseCompId + $offset,
                    'id_skema_shu' => $periodId,
                    'id_komponen_induk' => $parentOffset ? ($baseCompId + $parentOffset) : null,
                    'kode_komponen' => $code,
                    'nama_komponen' => $name,
                    'persentase' => $percentage,
                    'dasar_perhitungan' => $basis,
                    'jenis_penerima' => $receiverType,
                    'id_peran' => $roleId,
                    'urutan' => $order,
                ]);
            }

            // 2. Periode SHU
            $totalShu = $cfg['setelah_pajak'];
            $this->putById('periode_shu', 'id_periode_shu', [
                'id_periode_shu' => $periodId,
                'tahun_buku' => $year,
                'tanggal_mulai' => "{$year}-01-01",
                'tanggal_selesai' => "{$year}-12-31",
                'id_skema_shu' => $periodId,
                'total_pendapatan' => number_format($cfg['pendapatan'], 2, '.', ''),
                'total_beban' => number_format($cfg['beban'], 2, '.', ''),
                'shu_sebelum_pajak' => number_format($cfg['sebelum_pajak'], 2, '.', ''),
                'pajak_penghasilan' => number_format($cfg['pajak'], 2, '.', ''),
                'shu_setelah_pajak' => number_format($totalShu, 2, '.', ''),
                'status' => $cfg['period_status'],
                'tanggal_rapat' => $cfg['tanggal_rapat'],
                'nomor_keputusan' => $cfg['nomor_keputusan'],
                'dihitung_oleh' => $bendaharaId,
                'disetujui_oleh' => $cfg['period_status'] === 'selesai' ? $ketuaId : null,
                'disetujui_pada' => $cfg['period_status'] === 'selesai' ? $cfg['approved_at'] : null,
                'created_at' => "{$year}-12-31 15:00:00",
                'updated_at' => $cfg['approved_at'],
            ]);

            // 3. Hasil Alokasi SHU
            $cadangan = round($totalShu * 0.20, 2);
            $anggotaTotal = round($totalShu * 0.50, 2);
            $pengurusPengawasTotal = round($totalShu * 0.15, 2);
            $karyawan = round($totalShu * 0.05, 2);
            $sosial = round($totalShu * 0.05, 2);
            $pendidikan = round($totalShu * 0.025, 2);
            $pembangunan = round($totalShu * 0.025, 2);

            $anggotaSimpanan = round($anggotaTotal * 0.50, 2);
            $anggotaPinjaman = round($anggotaTotal * 0.25, 2);
            $anggotaPembelian = round($anggotaTotal * 0.25, 2);

            $pengurusBagian = round($pengurusPengawasTotal * (2 / 3), 2);
            $pengawasBagian = round($pengurusPengawasTotal - $pengurusBagian, 2);

            $allocations = [
                [1, '20.00', $totalShu, $cadangan],
                [2, '50.00', $totalShu, $anggotaTotal],
                [3, '15.00', $totalShu, $pengurusPengawasTotal],
                [4, '5.00', $totalShu, $karyawan],
                [5, '5.00', $totalShu, $sosial],
                [6, '2.50', $totalShu, $pendidikan],
                [7, '2.50', $totalShu, $pembangunan],
                [8, '50.00', $anggotaTotal, $anggotaSimpanan],
                [9, '25.00', $anggotaTotal, $anggotaPinjaman],
                [10, '25.00', $anggotaTotal, $anggotaPembelian],
                [11, '66.67', $pengurusPengawasTotal, $pengurusBagian],
                [12, '33.33', $pengurusPengawasTotal, $pengawasBagian],
            ];

            foreach ($allocations as [$compOffset, $percentage, $basis, $nominal]) {
                $this->putById('hasil_alokasi_shu', 'id_hasil_alokasi', [
                    'id_hasil_alokasi' => $allocationId++,
                    'id_periode_shu' => $periodId,
                    'id_komponen' => $baseCompId + $compOffset,
                    'persentase_snapshot' => $percentage,
                    'dasar_alokasi' => number_format($basis, 2, '.', ''),
                    'nominal_alokasi' => number_format($nominal, 2, '.', ''),
                ]);
            }

            // 4. Pembagian Penerima SHU Anggota & Pengurus
            $activeMembers = $cfg['members'];
            $countM = count($activeMembers);
            $savingsWeights = [];
            $loanWeights = [];
            $purchaseWeights = [];

            foreach (array_values($activeMembers) as $i => $mId) {
                $savingsWeights[] = max(2, 14 - ($i % 10));
                $loanWeights[] = in_array($mId, [16, 17, 18, 19], true) ? 0 : (($i % 8) + 2);
                $purchaseWeights[] = max(1, 10 - ($i % 7));
            }

            $compSimpananId = $baseCompId + 8;
            $compPinjamanId = $baseCompId + 9;
            $compPembelianId = $baseCompId + 10;
            $compPengurusId = $baseCompId + 11;
            $compPengawasId = $baseCompId + 12;

            $componentShares = [
                $compSimpananId => $this->splitAmount($anggotaSimpanan, $savingsWeights),
                $compPinjamanId => $this->splitAmount($anggotaPinjaman, $loanWeights),
                $compPembelianId => $this->splitAmount($anggotaPembelian, $purchaseWeights),
            ];

            $weightSets = [
                $compSimpananId => $savingsWeights,
                $compPinjamanId => $loanWeights,
                $compPembelianId => $purchaseWeights,
            ];

            $totals = [
                $compSimpananId => array_sum($savingsWeights) * 100000,
                $compPinjamanId => max(1, array_sum($loanWeights)) * 100000,
                $compPembelianId => array_sum($purchaseWeights) * 100000,
            ];

            $ketuaShare = round($pengurusBagian * 0.3655, 2);
            $bendaharaShare = round($pengurusBagian * 0.3275, 2);
            $sekretarisShare = round($pengurusBagian - $ketuaShare - $bendaharaShare, 2);

            $managementBonus = [
                16 => ['user' => $ketuaId, 'role' => 'pengurus', 'component' => $compPengurusId, 'gross' => $ketuaShare, 'basis' => $pengurusBagian],
                17 => ['user' => $bendaharaId, 'role' => 'pengurus', 'component' => $compPengurusId, 'gross' => $bendaharaShare, 'basis' => $pengurusBagian],
                18 => ['user' => $sekretarisId, 'role' => 'pengurus', 'component' => $compPengurusId, 'gross' => $sekretarisShare, 'basis' => $pengurusBagian],
                19 => ['user' => $pengawasId, 'role' => 'pengawas', 'component' => $compPengawasId, 'gross' => $pengawasBagian, 'basis' => $pengawasBagian],
            ];

            foreach (array_values($activeMembers) as $index => $memberId) {
                $currentRecipientId = $recipientId++;
                $gross = 0.0;
                $pendingDetailRows = [];

                foreach ([$compSimpananId, $compPinjamanId, $compPembelianId] as $compId) {
                    $share = $componentShares[$compId][$index];
                    $gross += $share;
                    $weight = $weightSets[$compId][$index];

                    $pendingDetailRows[] = [
                        'id_detail_hasil' => $detailId++,
                        'id_hasil_shu' => $currentRecipientId,
                        'id_komponen' => $compId,
                        'nilai_basis_penerima' => number_format($weight * 100000, 2, '.', ''),
                        'total_basis_komponen' => number_format($totals[$compId], 2, '.', ''),
                        'nominal_shu' => number_format($share, 2, '.', ''),
                    ];
                }

                $jenisPenerima = 'anggota';
                $idPengguna = null;

                if (isset($managementBonus[$memberId])) {
                    $bonus = $managementBonus[$memberId];
                    $gross += $bonus['gross'];
                    $jenisPenerima = $bonus['role'];
                    $idPengguna = $bonus['user'];

                    $pendingDetailRows[] = [
                        'id_detail_hasil' => $detailId++,
                        'id_hasil_shu' => $currentRecipientId,
                        'id_komponen' => $bonus['component'],
                        'nilai_basis_penerima' => number_format($bonus['gross'], 2, '.', ''),
                        'total_basis_komponen' => number_format($bonus['basis'], 2, '.', ''),
                        'nominal_shu' => number_format($bonus['gross'], 2, '.', ''),
                    ];
                }

                $tax = round($gross * 0.10, 2);
                $otherDeduction = ($year === 2025 && $memberId === 3) ? 250000.00 : 0.00;
                $net = max(0, round($gross - $tax - $otherDeduction, 2));

                if ($year === 2024) {
                    // Tahun 2024: seluruh SHU anggota sudah dibayar lunas di Maret 2025
                    $paid = $net;
                    $status = 'lunas';
                } elseif ($year === 2025) {
                    // Tahun 2025: variasi lunas, sebagian, dan belum
                    if (in_array($memberId, [1, 2], true)) {
                        $paid = $net;
                        $status = 'lunas';
                    } elseif (in_array($memberId, [3, 4, 5], true)) {
                        $paid = min($net, [3 => 2000000.00, 4 => 1750000.00, 5 => 800000.00][$memberId]);
                        $status = $paid >= $net ? 'lunas' : 'sebagian';
                    } else {
                        $paid = 0.00;
                        $status = 'belum';
                    }
                } else {
                    // Tahun 2026: masih tahap dihitung
                    $paid = 0.00;
                    $status = 'belum';
                }

                $this->putById('hasil_shu_penerima', 'id_hasil_shu', [
                    'id_hasil_shu' => $currentRecipientId,
                    'id_periode_shu' => $periodId,
                    'id_anggota' => $memberId,
                    'id_pengguna' => $idPengguna,
                    'jenis_penerima' => $jenisPenerima,
                    'nama_penerima_snapshot' => $members[$memberId] ?? ('Anggota ' . $memberId),
                    'nominal_shu_bruto' => number_format($gross, 2, '.', ''),
                    'potongan_pajak' => number_format($tax, 2, '.', ''),
                    'potongan_lain' => number_format($otherDeduction, 2, '.', ''),
                    'nominal_shu_bersih' => number_format($net, 2, '.', ''),
                    'total_dibayar' => number_format($paid, 2, '.', ''),
                    'status_pembayaran' => $status,
                    'created_at' => "{$year}-12-31 16:00:00",
                    'updated_at' => $cfg['approved_at'],
                ]);

                foreach ($pendingDetailRows as $detailRow) {
                    $this->putById('detail_hasil_shu', 'id_detail_hasil', $detailRow);
                }

                // 6. Catat Pembayaran SHU bila sudah dibayar
                if ($paid > 0) {
                    $payYear = $year + 1;
                    $payDate = sprintf('%04d-03-%02d', $payYear, min(28, 5 + $index));
                    $this->putById('pembayaran_shu', 'id_pembayaran_shu', [
                        'id_pembayaran_shu' => $paymentId,
                        'id_hasil_shu' => $currentRecipientId,
                        'nominal_pembayaran' => number_format($paid, 2, '.', ''),
                        'tanggal_pembayaran' => $payDate,
                        'metode_pembayaran' => $paymentId % 2 === 0 ? 'transfer' : 'tunai',
                        'nomor_referensi' => sprintf('SHU-%04d-%04d', $year, $paymentId),
                        'status' => 'dibayar',
                        'id_transaksi_keuangan' => null,
                        'dicatat_oleh' => $bendaharaId,
                        'diverifikasi_oleh' => $adminId,
                        'catatan' => "Pembayaran alokasi SHU Tahun Buku {$year} sesuai AD/ART Notaris.",
                        'created_at' => $payDate . ' 10:00:00',
                        'updated_at' => $payDate . ' 10:30:00',
                    ]);
                    $paymentId++;
                }
            }

            // 5. Penerima Dana Kelembagaan (Cadangan, Karyawan, Sosial, Pendidikan, Pembangunan)
            $danaPenerima = [
                ['komponen_id' => $baseCompId + 1, 'nama' => 'Dana Cadangan Koperasi', 'nominal' => $cadangan, 'jenis' => 'dana'],
                ['komponen_id' => $baseCompId + 4, 'nama' => 'Dana Kesejahteraan Karyawan', 'nominal' => $karyawan, 'jenis' => 'karyawan'],
                ['komponen_id' => $baseCompId + 5, 'nama' => 'Dana Sosial Koperasi', 'nominal' => $sosial, 'jenis' => 'dana'],
                ['komponen_id' => $baseCompId + 6, 'nama' => 'Dana Pendidikan Koperasi', 'nominal' => $pendidikan, 'jenis' => 'dana'],
                ['komponen_id' => $baseCompId + 7, 'nama' => 'Dana Pembangunan Wilayah Kerja', 'nominal' => $pembangunan, 'jenis' => 'dana'],
            ];

            foreach ($danaPenerima as $dana) {
                $currentDanaId = $recipientId++;
                $paidDana = $year === 2024 ? $dana['nominal'] : 0.00;
                $statusDana = $year === 2024 ? 'lunas' : 'belum';

                $this->putById('hasil_shu_penerima', 'id_hasil_shu', [
                    'id_hasil_shu' => $currentDanaId,
                    'id_periode_shu' => $periodId,
                    'id_anggota' => null,
                    'id_pengguna' => null,
                    'jenis_penerima' => $dana['jenis'],
                    'nama_penerima_snapshot' => $dana['nama'],
                    'nominal_shu_bruto' => number_format($dana['nominal'], 2, '.', ''),
                    'potongan_pajak' => '0.00',
                    'potongan_lain' => '0.00',
                    'nominal_shu_bersih' => number_format($dana['nominal'], 2, '.', ''),
                    'total_dibayar' => number_format($paidDana, 2, '.', ''),
                    'status_pembayaran' => $statusDana,
                    'created_at' => "{$year}-12-31 16:00:00",
                    'updated_at' => $cfg['approved_at'],
                ]);

                $this->putById('detail_hasil_shu', 'id_detail_hasil', [
                    'id_detail_hasil' => $detailId++,
                    'id_hasil_shu' => $currentDanaId,
                    'id_komponen' => $dana['komponen_id'],
                    'nilai_basis_penerima' => number_format($dana['nominal'], 2, '.', ''),
                    'total_basis_komponen' => number_format($dana['nominal'], 2, '.', ''),
                    'nominal_shu' => number_format($dana['nominal'], 2, '.', ''),
                ]);
            }
        }
    }

    private function splitAmount(float $total, array $weights): array
    {
        $sumWeights = max(1, array_sum($weights));
        $shares = [];
        $allocated = 0.0;
        $lastIndex = count($weights) - 1;

        foreach (array_values($weights) as $index => $weight) {
            if ($index === $lastIndex) {
                $share = round($total - $allocated, 2);
            } else {
                $share = round($total * $weight / $sumWeights, 2);
                $allocated += $share;
            }
            $shares[] = $share;
        }

        return $shares;
    }
}
