<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class PinjamanSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $users = DB::table('users')->pluck('id', 'email')->all();
        $bendaharaId = $users['bendahara@koperasi.test'] ?? 3;
        $ketuaId = $users['ketua@koperasi.test'] ?? 2;
        $adminId = $users['admin@koperasi.test'] ?? 1;

        DB::table('detail_pembayaran_pinjaman')->delete();
        DB::table('pembayaran_pinjaman')->delete();
        DB::table('angsuran_pinjaman')->delete();
        DB::table('periode_pinjaman')->delete();
        DB::table('pencairan_pinjaman')->delete();
        DB::table('pinjaman')->delete();

        // 1. Jenis Pinjaman
        $types = [
            1 => [
                'nama' => 'Pinjaman Reguler',
                'minimal' => '500000.00',
                'maksimal' => '10000000.00',
                'admin' => '30000.00',
                'periode' => 3,
                'min_tenor' => 1,
                'max_tenor' => 12,
                'jasa' => '1.00',
                'denda' => '0.00',
                'status' => 'aktif',
            ],
            2 => [
                'nama' => 'Pinjaman Penutup SP',
                'minimal' => '500000.00',
                'maksimal' => '1000000.00',
                'admin' => '20000.00',
                'periode' => 3,
                'min_tenor' => 1,
                'max_tenor' => 24,
                'jasa' => '1.50',
                'denda' => '0.00',
                'status' => 'aktif',
            ],
            3 => [
                'nama' => 'Pinjaman Modal Usaha Mikro',
                'minimal' => '2000000.00',
                'maksimal' => '25000000.00',
                'admin' => '50000.00',
                'periode' => 6,
                'min_tenor' => 3,
                'max_tenor' => 36,
                'jasa' => '1.25',
                'denda' => '10000.00',
                'status' => 'aktif',
            ],
            4 => [
                'nama' => 'Pinjaman Darurat Kesejahteraan',
                'minimal' => '300000.00',
                'maksimal' => '3000000.00',
                'admin' => '15000.00',
                'periode' => 1,
                'min_tenor' => 1,
                'max_tenor' => 6,
                'jasa' => '0.50',
                'denda' => '0.00',
                'status' => 'aktif',
            ],
        ];

        foreach ($types as $id => $type) {
            $this->putById('jenis_pinjaman', 'id_jenis_pinjaman', [
                'id_jenis_pinjaman' => $id,
                'nama' => $type['nama'],
                'minimal_pinjaman' => $type['minimal'],
                'maksimal_pinjaman' => $type['maksimal'],
                'biaya_administrasi' => $type['admin'],
                'periode_biaya_bulan' => $type['periode'],
                'minimal_tenor' => $type['min_tenor'] ?? 1,
                'maksimal_tenor' => $type['max_tenor'] ?? 12,
                'persentase_jasa' => $type['jasa'] ?? 0.00,
                'denda_keterlambatan' => $type['denda'] ?? 0.00,
                'status' => $type['status'],
            ]);
        }

        // 2. Data Pinjaman Lintas Tahun (2023, 2024, 2025, 2026) & Seluruh Enum Status
        $loans = [
            // Tahun 2026 — Aktif, Lunas, Diajukan, Disetujui, Ditolak, Dibatalkan
            1 => [
                'member' => 1, 'type' => 1, 'nomor' => 'PJM-2026-0001', 'skema' => 'tetap',
                'apply' => '5000000.00', 'approved' => '5000000.00', 'tenor' => 10, 'approved_tenor' => 10,
                'tujuan' => 'Modal pembelian pupuk dan benih padi musim tanam 2026.', 'status' => 'aktif',
                'total' => '5280000.00', 'remaining' => '4000000.00', 'tanggal' => '2026-01-10',
                'diajukan' => '2026-01-10 09:00:00', 'disetujui' => '2026-01-13 11:00:00',
                'dicairkan' => '2026-01-15 10:30:00', 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
            2 => [
                'member' => 2, 'type' => 1, 'nomor' => 'PJM-2026-0002', 'skema' => 'bebas',
                'apply' => '3000000.00', 'approved' => '3000000.00', 'tenor' => 6, 'approved_tenor' => 6,
                'tujuan' => 'Perbaikan kios dan penambahan stok sembako warung.', 'status' => 'aktif',
                'total' => '3140000.00', 'remaining' => '2000000.00', 'tanggal' => '2026-02-02',
                'diajukan' => '2026-02-02 09:00:00', 'disetujui' => '2026-02-05 12:00:00',
                'dicairkan' => '2026-02-07 10:00:00', 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
            3 => [
                'member' => 3, 'type' => 3, 'nomor' => 'PJM-2026-0003', 'skema' => 'tetap',
                'apply' => '10000000.00', 'approved' => '8000000.00', 'tenor' => 12, 'approved_tenor' => 12,
                'tujuan' => 'Perbaikan saluran irigasi dan pompa air pertanian.', 'status' => 'aktif',
                'total' => '8510000.04', 'remaining' => '5999999.99', 'tanggal' => '2026-03-01',
                'diajukan' => '2026-03-01 09:00:00', 'disetujui' => '2026-03-04 14:00:00',
                'dicairkan' => '2026-03-06 10:00:00', 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
            4 => [
                'member' => 4, 'type' => 4, 'nomor' => 'PJM-2026-0004', 'skema' => 'tetap',
                'apply' => '2500000.00', 'approved' => '2500000.00', 'tenor' => 5, 'approved_tenor' => 5,
                'tujuan' => 'Kebutuhan pendidikan dan darurat keluarga.', 'status' => 'lunas',
                'total' => '2610000.00', 'remaining' => '0.00', 'tanggal' => '2026-04-01',
                'diajukan' => '2026-04-01 09:00:00', 'disetujui' => '2026-04-03 14:00:00',
                'dicairkan' => '2026-04-04 10:00:00', 'dilunasi' => '2026-09-10 15:00:00',
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
            5 => [
                'member' => 5, 'type' => 1, 'nomor' => 'PJM-2026-0005', 'skema' => 'tetap',
                'apply' => '4000000.00', 'approved' => null, 'tenor' => 8, 'approved_tenor' => null,
                'tujuan' => 'Modal membeli bibit dan pakan ternak bebek.', 'status' => 'diajukan',
                'total' => '0.00', 'remaining' => '0.00', 'tanggal' => '2026-10-15',
                'diajukan' => '2026-10-15 09:00:00', 'disetujui' => null,
                'dicairkan' => null, 'dilunasi' => null,
                'p1' => null, 'p2' => null, 'editor' => null,
            ],
            6 => [
                'member' => 6, 'type' => 1, 'nomor' => 'PJM-2026-0006', 'skema' => 'bebas',
                'apply' => '2000000.00', 'approved' => null, 'tenor' => 6, 'approved_tenor' => null,
                'tujuan' => 'Pembelian barang konsumtif non-produktif.', 'status' => 'ditolak',
                'total' => '0.00', 'remaining' => '0.00', 'tanggal' => '2026-08-01',
                'diajukan' => '2026-08-01 09:00:00', 'disetujui' => null,
                'dicairkan' => null, 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => null, 'editor' => $ketuaId,
            ],
            7 => [
                'member' => 7, 'type' => 3, 'nomor' => 'PJM-2026-0007', 'skema' => 'tetap',
                'apply' => '6000000.00', 'approved' => '5500000.00', 'tenor' => 12, 'approved_tenor' => 12,
                'tujuan' => 'Perluasan usaha perikanan dan pengadaan jaring.', 'status' => 'disetujui',
                'total' => '5850000.00', 'remaining' => '5500000.00', 'tanggal' => '2026-10-01',
                'diajukan' => '2026-10-01 09:00:00', 'disetujui' => '2026-10-05 15:00:00',
                'dicairkan' => null, 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
            8 => [
                'member' => 8, 'type' => 1, 'nomor' => 'PJM-2026-0008', 'skema' => 'tetap',
                'apply' => '1500000.00', 'approved' => null, 'tenor' => 4, 'approved_tenor' => null,
                'tujuan' => 'Perbaikan etalase toko (sudah disetujui Tahap 1 Bendahara, menunggu Ketua).', 'status' => 'diajukan',
                'total' => '0.00', 'remaining' => '0.00', 'tanggal' => '2026-10-20',
                'diajukan' => '2026-10-20 09:00:00', 'disetujui' => null,
                'dicairkan' => null, 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => null, 'editor' => $bendaharaId,
            ],
            9 => [
                'member' => 10, 'type' => 2, 'nomor' => 'PJM-2026-0009', 'skema' => 'bebas',
                'apply' => '1000000.00', 'approved' => null, 'tenor' => 3, 'approved_tenor' => null,
                'tujuan' => 'Pengajuan dibatalkan karena dana sudah terpenuhi.', 'status' => 'dibatalkan',
                'total' => '0.00', 'remaining' => '0.00', 'tanggal' => '2026-07-12',
                'diajukan' => '2026-07-12 09:00:00', 'disetujui' => null,
                'dicairkan' => null, 'dilunasi' => null,
                'p1' => null, 'p2' => null, 'editor' => null,
            ],

            // Tahun 2025 — Lunas & Macet
            10 => [
                'member' => 9, 'type' => 1, 'nomor' => 'PJM-2025-0001', 'skema' => 'tetap',
                'apply' => '4000000.00', 'approved' => '4000000.00', 'tenor' => 4, 'approved_tenor' => 4,
                'tujuan' => 'Pembelian kompresor dan kunci bengkel tahun 2025.', 'status' => 'lunas',
                'total' => '4190000.00', 'remaining' => '0.00', 'tanggal' => '2025-02-10',
                'diajukan' => '2025-02-10 09:00:00', 'disetujui' => '2025-02-12 11:00:00',
                'dicairkan' => '2025-02-15 10:00:00', 'dilunasi' => '2025-06-15 14:00:00',
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
            11 => [
                'member' => 11, 'type' => 1, 'nomor' => 'PJM-2025-0002', 'skema' => 'bebas',
                'apply' => '3000000.00', 'approved' => '3000000.00', 'tenor' => 6, 'approved_tenor' => 6,
                'tujuan' => 'Modal sewa lahan tani 2025 (mengalami gagal panen / macet).', 'status' => 'macet',
                'total' => '3150000.00', 'remaining' => '2100000.00', 'tanggal' => '2025-05-05',
                'diajukan' => '2025-05-05 09:00:00', 'disetujui' => '2025-05-08 13:00:00',
                'dicairkan' => '2025-05-10 10:00:00', 'dilunasi' => null,
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],

            // Tahun 2024 — Lunas
            12 => [
                'member' => 5, 'type' => 3, 'nomor' => 'PJM-2024-0001', 'skema' => 'tetap',
                'apply' => '6000000.00', 'approved' => '6000000.00', 'tenor' => 6, 'approved_tenor' => 6,
                'tujuan' => 'Pembangunan kandang ternak tahun 2024.', 'status' => 'lunas',
                'total' => '6290000.00', 'remaining' => '0.00', 'tanggal' => '2024-03-01',
                'diajukan' => '2024-03-01 09:00:00', 'disetujui' => '2024-03-04 10:00:00',
                'dicairkan' => '2024-03-06 10:00:00', 'dilunasi' => '2024-09-06 15:00:00',
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],

            // Tahun 2023 — Lunas
            13 => [
                'member' => 1, 'type' => 1, 'nomor' => 'PJM-2023-0001', 'skema' => 'tetap',
                'apply' => '3000000.00', 'approved' => '3000000.00', 'tenor' => 3, 'approved_tenor' => 3,
                'tujuan' => 'Modal awal pengolahan sawah tahun 2023.', 'status' => 'lunas',
                'total' => '3120000.00', 'remaining' => '0.00', 'tanggal' => '2023-04-10',
                'diajukan' => '2023-04-10 09:00:00', 'disetujui' => '2023-04-12 11:00:00',
                'dicairkan' => '2023-04-15 10:00:00', 'dilunasi' => '2023-07-15 14:00:00',
                'p1' => $bendaharaId, 'p2' => $ketuaId, 'editor' => $ketuaId,
            ],
        ];

        foreach ($loans as $id => $loan) {
            $this->putById('pinjaman', 'id_pinjaman', [
                'id_pinjaman' => $id,
                'id_anggota' => $loan['member'],
                'id_penyetuju_satu' => $loan['p1'],
                'id_penyetuju_dua' => $loan['p2'],
                'id_jenis_pinjaman' => $loan['type'],
                'nomor_pengajuan' => $loan['nomor'],
                'skema_pembayaran' => $loan['skema'],
                'jumlah_pokok_pengajuan' => $loan['apply'],
                'jumlah_pokok_disetujui' => $loan['approved'],
                'tenor_bulan_diajukan' => $loan['tenor'],
                'tenor_bulan_disetujui' => $loan['approved_tenor'],
                'tujuan' => $loan['tujuan'],
                'status' => $loan['status'],
                'total_kewajiban' => $loan['total'],
                'sisa_pinjaman' => $loan['remaining'],
                'diubah_oleh' => $loan['editor'],
                'tanggal_pengajuan' => $loan['tanggal'],
                'waktu_penyetujuan_satu' => $loan['p1'] ? ($loan['disetujui'] ?? '2026-10-21 10:00:00') : null,
                'waktu_penyetujuan_dua' => $loan['p2'] ? $loan['disetujui'] : null,
                'diajukan_pada' => $loan['diajukan'],
                'disetujui_pada' => $loan['disetujui'],
                'dicairkan_pada' => $loan['dicairkan'],
                'dilunasi_pada' => $loan['dilunasi'],
                'created_at' => $loan['diajukan'],
                'updated_at' => $loan['dilunasi'] ?? $loan['dicairkan'] ?? $loan['diajukan'],
            ]);
        }

        // 3. Pencairan Pinjaman untuk Pinjaman yang sudah dicairkan (1, 2, 3, 4, 10, 11, 12, 13)
        $disbursedLoans = [1, 2, 3, 4, 10, 11, 12, 13];
        foreach ($disbursedLoans as $idx => $loanId) {
            $cairId = $idx + 1;
            $yr = substr($loans[$loanId]['dicairkan'], 0, 4);
            $this->putById('pencairan_pinjaman', 'id_pencairan', [
                'id_pencairan' => $cairId,
                'id_pinjaman' => $loanId,
                'nominal' => $loans[$loanId]['approved'],
                'tanggal_pencairan' => substr($loans[$loanId]['dicairkan'], 0, 10),
                'metode_pembayaran' => $loanId % 2 === 0 ? 'transfer' : 'tunai',
                'nomor_referensi' => sprintf('CAIR-%s-%04d', $yr, $cairId),
                'status' => 'berhasil',
                'id_transaksi_keuangan' => null,
                'diproses_oleh' => $bendaharaId,
                'catatan' => 'Pencairan pinjaman anggota setelah persetujuan 2 tahap (Bendahara & Ketua).',
                'created_at' => $loans[$loanId]['dicairkan'],
                'updated_at' => $loans[$loanId]['dicairkan'],
            ]);
        }

        // 4. Jadwal Periode, Angsuran, & Pembayaran Pinjaman Lintas Tahun (2023-2026)
        $schedule = [
            1 => ['tenor' => 10, 'principal' => 500000.00, 'service' => 25000.00, 'admin' => 30000.00, 'start_due' => '2026-02-15', 'period_start' => '2026-01-15', 'period_end' => '2026-11-15', 'start_balance' => 5000000.00, 'paid' => 2],
            2 => ['tenor' => 6, 'principal' => 500000.00, 'service' => 20000.00, 'admin' => 20000.00, 'start_due' => '2026-03-15', 'period_start' => '2026-02-07', 'period_end' => '2026-08-07', 'start_balance' => 3000000.00, 'paid' => 2],
            3 => ['tenor' => 12, 'principal' => 666666.67, 'service' => 40000.00, 'admin' => 30000.00, 'start_due' => '2026-04-06', 'period_start' => '2026-03-06', 'period_end' => '2027-03-06', 'start_balance' => 8000000.00, 'paid' => 3],
            4 => ['tenor' => 5, 'principal' => 500000.00, 'service' => 20000.00, 'admin' => 10000.00, 'start_due' => '2026-05-04', 'period_start' => '2026-04-04', 'period_end' => '2026-09-04', 'start_balance' => 2500000.00, 'paid' => 5],
            10 => ['tenor' => 4, 'principal' => 1000000.00, 'service' => 40000.00, 'admin' => 30000.00, 'start_due' => '2025-03-15', 'period_start' => '2025-02-15', 'period_end' => '2025-06-15', 'start_balance' => 4000000.00, 'paid' => 4],
            11 => ['tenor' => 6, 'principal' => 500000.00, 'service' => 20000.00, 'admin' => 30000.00, 'start_due' => '2025-06-10', 'period_start' => '2025-05-10', 'period_end' => '2025-11-10', 'start_balance' => 3000000.00, 'paid' => 2],
            12 => ['tenor' => 6, 'principal' => 1000000.00, 'service' => 40000.00, 'admin' => 50000.00, 'start_due' => '2024-04-06', 'period_start' => '2024-03-06', 'period_end' => '2024-09-06', 'start_balance' => 6000000.00, 'paid' => 6],
            13 => ['tenor' => 3, 'principal' => 1000000.00, 'service' => 30000.00, 'admin' => 30000.00, 'start_due' => '2023-05-15', 'period_start' => '2023-04-15', 'period_end' => '2023-07-15', 'start_balance' => 3000000.00, 'paid' => 3],
        ];

        $periodId = 1;
        $installmentId = 1;
        $paymentId = 1;
        $detailPaymentId = 1;

        foreach ($schedule as $loanId => $config) {
            $this->putById('periode_pinjaman', 'id_periode_pinjaman', [
                'id_periode_pinjaman' => $periodId,
                'id_pinjaman' => $loanId,
                'nomor_periode' => 1,
                'tanggal_mulai' => $config['period_start'],
                'tanggal_selesai' => $config['period_end'],
                'saldo_awal' => number_format($config['start_balance'], 2, '.', ''),
                'biaya_administrasi' => number_format($config['admin'], 2, '.', ''),
                'status_biaya' => 'dibayar',
                'saldo_akhir' => $loans[$loanId]['remaining'],
                'status' => $loans[$loanId]['status'] === 'lunas' ? 'lunas' : 'berjalan',
                'created_at' => $config['period_start'] . ' 10:00:00',
                'updated_at' => $config['period_start'] . ' 10:00:00',
            ]);

            $dueBase = new \DateTimeImmutable($config['start_due']);

            for ($n = 1; $n <= $config['tenor']; $n++) {
                $principal = $config['principal'];
                $service = $config['service'];
                $adminFee = $n === 1 ? $config['admin'] : 0.0;
                $total = $principal + $service + $adminFee;
                $isPaid = $n <= $config['paid'];
                $due = $dueBase->modify('+' . ($n - 1) . ' months')->format('Y-m-d');
                $paidAmount = $isPaid ? $total : 0.0;

                $this->putById('angsuran_pinjaman', 'id_angsuran', [
                    'id_angsuran' => $installmentId,
                    'id_periode_pinjaman' => $periodId,
                    'nomor_angsuran' => $n,
                    'tanggal_jatuh_tempo' => $due,
                    'jumlah_pokok' => number_format($principal, 2, '.', ''),
                    'jumlah_jasa' => number_format($service, 2, '.', ''),
                    'jumlah_biaya_administrasi' => number_format($adminFee, 2, '.', ''),
                    'total_tagihan' => number_format($total, 2, '.', ''),
                    'jumlah_dibayar' => number_format($paidAmount, 2, '.', ''),
                    'sisa_tagihan' => number_format($isPaid ? 0 : $total, 2, '.', ''),
                    'status' => $isPaid ? 'lunas' : ($due < '2026-10-01' ? 'terlambat' : 'belum_bayar'),
                    'created_at' => $config['period_start'] . ' 10:00:00',
                    'updated_at' => $due . ' 15:00:00',
                ]);

                if ($isPaid) {
                    $yr = substr($due, 0, 4);
                    $this->putById('pembayaran_pinjaman', 'id_pembayaran_pinjaman', [
                        'id_pembayaran_pinjaman' => $paymentId,
                        'id_pinjaman' => $loanId,
                        'id_angsuran' => $installmentId,
                        'nominal' => number_format($total, 2, '.', ''),
                        'tanggal_pembayaran' => $due,
                        'metode_pembayaran' => $paymentId % 2 === 0 ? 'transfer' : 'tunai',
                        'nomor_kwitansi' => sprintf('KW-PJM-%s-%04d', $yr, $paymentId),
                        'status' => 'terverifikasi',
                        'id_transaksi_keuangan' => null,
                        'dicatat_oleh' => $bendaharaId,
                        'diverifikasi_oleh' => $adminId,
                        'diverifikasi_pada' => $due . ' 15:00:00',
                        'catatan' => "Pembayaran angsuran ke-{$n} pinjaman {$loans[$loanId]['nomor']} terverifikasi.",
                        'created_at' => $due . ' 14:30:00',
                        'updated_at' => $due . ' 15:00:00',
                    ]);

                    $this->putById('detail_pembayaran_pinjaman', 'id_detail_pembayaran', [
                        'id_detail_pembayaran' => $detailPaymentId++,
                        'id_pembayaran_pinjaman' => $paymentId,
                        'jenis_komponen' => 'pokok',
                        'nominal' => number_format($principal, 2, '.', ''),
                        'catatan' => 'Pengurangan pokok pinjaman.',
                    ]);

                    $this->putById('detail_pembayaran_pinjaman', 'id_detail_pembayaran', [
                        'id_detail_pembayaran' => $detailPaymentId++,
                        'id_pembayaran_pinjaman' => $paymentId,
                        'jenis_komponen' => 'jasa',
                        'nominal' => number_format($service, 2, '.', ''),
                        'catatan' => 'Pendapatan jasa pinjaman.',
                    ]);

                    if ($adminFee > 0) {
                        $this->putById('detail_pembayaran_pinjaman', 'id_detail_pembayaran', [
                            'id_detail_pembayaran' => $detailPaymentId++,
                            'id_pembayaran_pinjaman' => $paymentId,
                            'jenis_komponen' => 'administrasi',
                            'nominal' => number_format($adminFee, 2, '.', ''),
                            'catatan' => 'Biaya administrasi periode pinjaman.',
                        ]);
                    }

                    $paymentId++;
                } elseif ($loanId === 1 && $n === 3) {
                    // Tambahkan 1 pembayaran angsuran berstatus 'menunggu_verifikasi' untuk simulasi verifikasi Bendahara!
                    $this->putById('pembayaran_pinjaman', 'id_pembayaran_pinjaman', [
                        'id_pembayaran_pinjaman' => $paymentId,
                        'id_pinjaman' => $loanId,
                        'id_angsuran' => $installmentId,
                        'nominal' => number_format($total, 2, '.', ''),
                        'tanggal_pembayaran' => '2026-10-25',
                        'metode_pembayaran' => 'transfer',
                        'nomor_kwitansi' => sprintf('KW-PJM-2026-%04d', $paymentId),
                        'status' => 'menunggu_verifikasi',
                        'id_transaksi_keuangan' => null,
                        'dicatat_oleh' => $users['anggota01@koperasi.test'] ?? $bendaharaId,
                        'diverifikasi_oleh' => null,
                        'diverifikasi_pada' => null,
                        'catatan' => 'Setoran angsuran ke-3 via transfer BRI (menunggu verifikasi Bendahara).',
                        'created_at' => '2026-10-25 11:00:00',
                        'updated_at' => '2026-10-25 11:00:00',
                    ]);
                    $this->putById('detail_pembayaran_pinjaman', 'id_detail_pembayaran', [
                        'id_detail_pembayaran' => $detailPaymentId++,
                        'id_pembayaran_pinjaman' => $paymentId,
                        'jenis_komponen' => 'pokok',
                        'nominal' => number_format($principal, 2, '.', ''),
                        'catatan' => 'Pengurangan pokok pinjaman.',
                    ]);
                    $this->putById('detail_pembayaran_pinjaman', 'id_detail_pembayaran', [
                        'id_detail_pembayaran' => $detailPaymentId++,
                        'id_pembayaran_pinjaman' => $paymentId,
                        'jenis_komponen' => 'jasa',
                        'nominal' => number_format($service, 2, '.', ''),
                        'catatan' => 'Pendapatan jasa pinjaman.',
                    ]);
                    $paymentId++;
                }

                $installmentId++;
            }

            $periodId++;
        }
    }
}
