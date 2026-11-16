<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class KeuanganDanAkuntansiSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $users = DB::table('users')->pluck('id', 'email')->all();
        $adminId = $users['admin@koperasi.test'] ?? 1;
        $ketuaId = $users['ketua@koperasi.test'] ?? 2;
        $bendaharaId = $users['bendahara@koperasi.test'] ?? 3;
        $sekretarisId = $users['sekretaris@koperasi.test'] ?? 4;

        $categories = DB::table('kategori_transaksi_keuangan')->pluck('id_kategori_transaksi', 'kode')->all();
        $accountsByCode = DB::table('accounting_accounts')->pluck('id', 'code')->all();

        // 1. Bersihkan tabel akuntansi & keuangan dengan urutan aman terhadap FK RESTRICT
        DB::table('general_journal_lines')->delete();
        DB::table('general_journals')->update([
            'reversal_of_id' => null,
            'finance_transaction_id' => null,
        ]);
        DB::table('general_journals')->delete();
        DB::table('accounting_periods')->delete();

        DB::table('transaksi_simpanan')->update(['id_transaksi_keuangan' => null]);
        DB::table('pencairan_pinjaman')->update(['id_transaksi_keuangan' => null]);
        DB::table('pembayaran_pinjaman')->update(['id_transaksi_keuangan' => null]);
        DB::table('pembelian_barang')->update(['id_transaksi_keuangan' => null]);
        DB::table('penjualan_barang')->update(['id_transaksi_keuangan' => null]);
        DB::table('pembayaran_shu')->update(['id_transaksi_keuangan' => null]);
        DB::table('transaksi_keuangan')->delete();
        DB::table('log_audit')->delete();

        $finId = 1;

        $resolveKasBankId = function (?string $metode): int {
            $m = strtolower($metode ?? 'tunai');
            if (str_contains($m, 'qris')) {
                return 3; // BANK-MDR
            }
            if (str_contains($m, 'transfer') || str_contains($m, 'bank')) {
                return 2; // BANK-BRI
            }
            return 1; // KAS-001
        };

        // 2. Sinkronisasi Transaksi Simpanan ('diterima') -> Transaksi Keuangan
        $simpananRows = DB::table('transaksi_simpanan as ts')
            ->join('simpanan as s', 's.id_simpanan', '=', 'ts.id_simpanan')
            ->join('jenis_simpanan as js', 'js.id_jenis_simpanan', '=', 's.id_jenis_simpanan')
            ->join('anggota as a', 'a.id_anggota', '=', 'ts.id_anggota')
            ->where('ts.status', 'diterima')
            ->orderBy('ts.tanggal_pembayaran')
            ->orderBy('ts.id_transaksi_simpanan')
            ->select([
                'ts.*',
                'js.kode as kode_jenis',
                'js.nama as nama_jenis',
                'a.nama_lengkap',
            ])
            ->get();

        foreach ($simpananRows as $row) {
            $isTarik = strtolower($row->jenis_transaksi) === 'tarik';
            $kodeKat = $isTarik ? 'PENARIKAN_SIMPANAN' : ('SIMPANAN_' . strtoupper($row->kode_jenis));
            $katId = $categories[$kodeKat] ?? ($isTarik ? ($categories['PENARIKAN_SIMPANAN'] ?? 4) : ($categories['SIMPANAN_SUKARELA'] ?? 3));
            $akunId = $resolveKasBankId($row->metode_pembayaran);
            $dateCompact = str_replace('-', '', $row->tanggal_pembayaran);
            $prefix = $isTarik ? 'TRX-SIMP-OUT' : 'TRX-SIMP-IN';

            $currentFinId = $finId++;
            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => sprintf('%s-%s-%04d', $prefix, $dateCompact, $row->id_transaksi_simpanan),
                'id_kategori_transaksi' => $katId,
                'nominal' => $row->nominal,
                'tanggal_transaksi' => $row->tanggal_pembayaran,
                'metode_pembayaran' => $row->metode_pembayaran,
                'id_akun_kas_asal' => $isTarik ? $akunId : null,
                'id_akun_kas_tujuan' => $isTarik ? null : $akunId,
                'referensi_modul' => 'simpanan',
                'referensi_id' => $row->id_transaksi_simpanan,
                'deskripsi' => sprintf(
                    '%s %s a.n. %s',
                    $isTarik ? 'Penarikan' : 'Setoran',
                    $row->nama_jenis,
                    $row->nama_lengkap
                ),
                'status' => 'dibukukan',
                'dicatat_oleh' => $row->dicatat_oleh ?? $bendaharaId,
                'diverifikasi_oleh' => $bendaharaId,
                'diverifikasi_pada' => $row->tanggal_pembayaran . ' 11:00:00',
                'created_at' => $row->tanggal_pembayaran . ' 10:00:00',
                'updated_at' => $row->tanggal_pembayaran . ' 11:00:00',
            ]);

            DB::table('transaksi_simpanan')
                ->where('id_transaksi_simpanan', $row->id_transaksi_simpanan)
                ->update(['id_transaksi_keuangan' => $currentFinId]);
        }

        // 3. Sinkronisasi Pencairan Pinjaman ('dicairkan' / 'berhasil') -> Transaksi Keuangan (Keluar)
        $disbursements = DB::table('pencairan_pinjaman as pp')
            ->join('pinjaman as p', 'p.id_pinjaman', '=', 'pp.id_pinjaman')
            ->join('anggota as a', 'a.id_anggota', '=', 'p.id_anggota')
            ->whereIn('pp.status', ['dicairkan', 'berhasil'])
            ->orderBy('pp.tanggal_pencairan')
            ->select(['pp.*', 'p.nomor_pengajuan', 'a.nama_lengkap'])
            ->get();

        foreach ($disbursements as $row) {
            $currentFinId = $finId++;
            $akunId = $resolveKasBankId($row->metode_pembayaran);
            $dateCompact = str_replace('-', '', $row->tanggal_pencairan);

            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => sprintf('TRX-PINJ-OUT-%s-%04d', $dateCompact, $row->id_pencairan),
                'id_kategori_transaksi' => $categories['PENCAIRAN_PINJAMAN'] ?? 5,
                'nominal' => $row->nominal,
                'tanggal_transaksi' => $row->tanggal_pencairan,
                'metode_pembayaran' => $row->metode_pembayaran,
                'id_akun_kas_asal' => $akunId,
                'id_akun_kas_tujuan' => null,
                'referensi_modul' => 'pencairan_pinjaman',
                'referensi_id' => $row->id_pencairan,
                'deskripsi' => sprintf('Pencairan pinjaman %s a.n. %s', $row->nomor_pengajuan, $row->nama_lengkap),
                'status' => 'dibukukan',
                'dicatat_oleh' => $row->diproses_oleh ?? $bendaharaId,
                'diverifikasi_oleh' => $bendaharaId,
                'diverifikasi_pada' => $row->tanggal_pencairan . ' 13:00:00',
                'created_at' => $row->tanggal_pencairan . ' 12:00:00',
                'updated_at' => $row->tanggal_pencairan . ' 13:00:00',
            ]);

            DB::table('pencairan_pinjaman')
                ->where('id_pencairan', $row->id_pencairan)
                ->update(['id_transaksi_keuangan' => $currentFinId]);
        }

        // 4. Sinkronisasi Pembayaran Pinjaman ('terverifikasi') -> Transaksi Keuangan (Masuk)
        $loanPayments = DB::table('pembayaran_pinjaman as byr')
            ->join('pinjaman as p', 'p.id_pinjaman', '=', 'byr.id_pinjaman')
            ->join('anggota as a', 'a.id_anggota', '=', 'p.id_anggota')
            ->where('byr.status', 'terverifikasi')
            ->orderBy('byr.tanggal_pembayaran')
            ->select(['byr.*', 'p.nomor_pengajuan', 'a.nama_lengkap'])
            ->get();

        foreach ($loanPayments as $row) {
            $currentFinId = $finId++;
            $akunId = $resolveKasBankId($row->metode_pembayaran);
            $dateCompact = str_replace('-', '', $row->tanggal_pembayaran);

            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => sprintf('TRX-ANGS-IN-%s-%04d', $dateCompact, $row->id_pembayaran_pinjaman),
                'id_kategori_transaksi' => $categories['ANGSURAN_POKOK'] ?? 6,
                'nominal' => $row->nominal,
                'tanggal_transaksi' => $row->tanggal_pembayaran,
                'metode_pembayaran' => $row->metode_pembayaran,
                'id_akun_kas_asal' => null,
                'id_akun_kas_tujuan' => $akunId,
                'referensi_modul' => 'pembayaran_pinjaman',
                'referensi_id' => $row->id_pembayaran_pinjaman,
                'deskripsi' => sprintf('Pembayaran angsuran %s (%s) a.n. %s', $row->nomor_kwitansi, $row->nomor_pengajuan, $row->nama_lengkap),
                'status' => 'dibukukan',
                'dicatat_oleh' => $row->dicatat_oleh ?? $bendaharaId,
                'diverifikasi_oleh' => $row->diverifikasi_oleh ?? $bendaharaId,
                'diverifikasi_pada' => $row->diverifikasi_pada ?? ($row->tanggal_pembayaran . ' 15:00:00'),
                'created_at' => $row->tanggal_pembayaran . ' 14:00:00',
                'updated_at' => $row->tanggal_pembayaran . ' 15:00:00',
            ]);

            DB::table('pembayaran_pinjaman')
                ->where('id_pembayaran_pinjaman', $row->id_pembayaran_pinjaman)
                ->update(['id_transaksi_keuangan' => $currentFinId]);
        }

        // 5. Sinkronisasi Pembelian Barang ('selesai') -> Transaksi Keuangan (Keluar)
        $purchases = DB::table('pembelian_barang')
            ->where('status', 'selesai')
            ->orderBy('tanggal_pembelian')
            ->get();

        foreach ($purchases as $row) {
            $currentFinId = $finId++;
            $dateCompact = str_replace('-', '', $row->tanggal_pembelian);

            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => sprintf('TRX-BELI-OUT-%s-%04d', $dateCompact, $row->id_pembelian_barang),
                'id_kategori_transaksi' => $categories['PEMBELIAN_BARANG'] ?? 8,
                'nominal' => $row->total_pembelian,
                'tanggal_transaksi' => $row->tanggal_pembelian,
                'metode_pembayaran' => 'transfer',
                'id_akun_kas_asal' => 2, // BANK-BRI
                'id_akun_kas_tujuan' => null,
                'referensi_modul' => 'pembelian_barang',
                'referensi_id' => $row->id_pembelian_barang,
                'deskripsi' => sprintf('Pembelian persediaan %s dari %s', $row->nomor_pembelian, $row->nama_pemasok),
                'status' => 'dibukukan',
                'dicatat_oleh' => $row->dicatat_oleh ?? $bendaharaId,
                'diverifikasi_oleh' => $bendaharaId,
                'diverifikasi_pada' => $row->tanggal_pembelian . ' 11:00:00',
                'created_at' => $row->tanggal_pembelian . ' 10:00:00',
                'updated_at' => $row->tanggal_pembelian . ' 11:00:00',
            ]);

            DB::table('pembelian_barang')
                ->where('id_pembelian_barang', $row->id_pembelian_barang)
                ->update(['id_transaksi_keuangan' => $currentFinId]);
        }

        // 6. Sinkronisasi Penjualan Barang ('selesai') -> Transaksi Keuangan (Masuk)
        $sales = DB::table('penjualan_barang')
            ->where('status', 'selesai')
            ->orderBy('tanggal_penjualan')
            ->get();

        foreach ($sales as $row) {
            $currentFinId = $finId++;
            $dateCompact = str_replace('-', '', $row->tanggal_penjualan);

            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => sprintf('TRX-JUAL-IN-%s-%04d', $dateCompact, $row->id_penjualan_barang),
                'id_kategori_transaksi' => $categories['PENJUALAN_BARANG'] ?? 9,
                'nominal' => $row->total_penjualan,
                'tanggal_transaksi' => $row->tanggal_penjualan,
                'metode_pembayaran' => 'tunai',
                'id_akun_kas_asal' => null,
                'id_akun_kas_tujuan' => 1, // KAS-001
                'referensi_modul' => 'penjualan_barang',
                'referensi_id' => $row->id_penjualan_barang,
                'deskripsi' => sprintf('Penjualan unit usaha %s', $row->nomor_penjualan),
                'status' => 'dibukukan',
                'dicatat_oleh' => $row->dicatat_oleh ?? $bendaharaId,
                'diverifikasi_oleh' => $bendaharaId,
                'diverifikasi_pada' => $row->tanggal_penjualan . ' 15:00:00',
                'created_at' => $row->tanggal_penjualan . ' 14:00:00',
                'updated_at' => $row->tanggal_penjualan . ' 15:00:00',
            ]);

            DB::table('penjualan_barang')
                ->where('id_penjualan_barang', $row->id_penjualan_barang)
                ->update(['id_transaksi_keuangan' => $currentFinId]);
        }

        // 7. Sinkronisasi Pembayaran SHU ('dibayar') -> Transaksi Keuangan (Keluar)
        $shuPayouts = DB::table('pembayaran_shu as ps')
            ->join('hasil_shu_penerima as hsp', 'hsp.id_hasil_shu', '=', 'ps.id_hasil_shu')
            ->where('ps.status', 'dibayar')
            ->orderBy('ps.tanggal_pembayaran')
            ->select(['ps.*', 'hsp.nama_penerima_snapshot'])
            ->get();

        foreach ($shuPayouts as $row) {
            $currentFinId = $finId++;
            $akunId = $resolveKasBankId($row->metode_pembayaran);
            $dateCompact = str_replace('-', '', $row->tanggal_pembayaran);

            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => sprintf('TRX-SHU-OUT-%s-%04d', $dateCompact, $row->id_pembayaran_shu),
                'id_kategori_transaksi' => $categories['PEMBAYARAN_SHU'] ?? 17,
                'nominal' => $row->nominal_pembayaran,
                'tanggal_transaksi' => $row->tanggal_pembayaran,
                'metode_pembayaran' => $row->metode_pembayaran,
                'id_akun_kas_asal' => $akunId,
                'id_akun_kas_tujuan' => null,
                'referensi_modul' => 'pembayaran_shu',
                'referensi_id' => $row->id_pembayaran_shu,
                'deskripsi' => sprintf('Pembayaran SHU %s kepada %s', $row->nomor_referensi, $row->nama_penerima_snapshot),
                'status' => 'dibukukan',
                'dicatat_oleh' => $row->dicatat_oleh ?? $bendaharaId,
                'diverifikasi_oleh' => $row->diverifikasi_oleh ?? $adminId,
                'diverifikasi_pada' => $row->tanggal_pembayaran . ' 11:00:00',
                'created_at' => $row->tanggal_pembayaran . ' 10:00:00',
                'updated_at' => $row->tanggal_pembayaran . ' 11:00:00',
            ]);

            DB::table('pembayaran_shu')
                ->where('id_pembayaran_shu', $row->id_pembayaran_shu)
                ->update(['id_transaksi_keuangan' => $currentFinId]);
        }

        // 8. Transaksi Keuangan Operasional Mandiri lintas 2023 - 2026 & lintas status
        $operationalTx = [
            // 2023
            ['TRX-OPR-2023-0001', 'PEMBELIAN_ASET', '24000000.00', '2023-01-15', 'transfer', 2, null, 'Pembelian 3 unit Laptop Administrasi ThinkPad', 'dibukukan'],
            ['TRX-OPR-2023-0002', 'BEBAN_LEGALITAS', '4500000.00', '2023-02-05', 'transfer', 2, null, 'Biaya pengesahan akta perubahan AD/ART Notaris', 'dibukukan'],
            ['TRX-OPR-2023-0003', 'BEBAN_SEWA', '18000000.00', '2023-03-01', 'transfer', 2, null, 'Pembayaran sewa gedung kantor koperasi tahun 2023', 'dibukukan'],
            ['TRX-OPR-2023-0004', 'BEBAN_GAJI', '24000000.00', '2023-06-28', 'transfer', 2, null, 'Pembayaran honorarium staf & pengelola semester I 2023', 'dibukukan'],
            ['TRX-OPR-2023-0005', 'PENDAPATAN_LAIN', '3250000.00', '2023-09-30', 'transfer', null, 2, 'Pendapatan jasa giro & bunga bank BRI 2023', 'dibukukan'],
            ['TRX-OPR-2023-0006', 'BEBAN_GAJI', '24000000.00', '2023-12-27', 'transfer', 2, null, 'Pembayaran honorarium staf & pengelola semester II 2023', 'dibukukan'],
            // 2024
            ['TRX-OPR-2024-0001', 'PEMBELIAN_ASET', '6000000.00', '2024-01-20', 'transfer', 2, null, 'Pembelian 8 set Rak Gudang Besi unit usaha', 'dibukukan'],
            ['TRX-OPR-2024-0002', 'BEBAN_RAPAT', '6500000.00', '2024-02-10', 'tunai', 1, null, 'Penyelenggaraan Rapat Anggota Tahunan (RAT) TB 2023', 'dibukukan'],
            ['TRX-OPR-2024-0003', 'BEBAN_SEWA', '20000000.00', '2024-03-02', 'transfer', 2, null, 'Pembayaran sewa gedung kantor koperasi tahun 2024', 'dibukukan'],
            ['TRX-OPR-2024-0004', 'BEBAN_ATK', '2400000.00', '2024-05-14', 'tunai', 1, null, 'Pengadaan buku anggota, cetak kwitansi, dan ATK kantor', 'dibukukan'],
            ['TRX-OPR-2024-0005', 'TRANSFER_ANTAR_KAS', '15000000.00', '2024-07-10', 'transfer', 1, 2, 'Setor kelebihan kas tunai kantor ke Rekening BRI Koperasi', 'dibukukan'],
            ['TRX-OPR-2024-0006', 'BEBAN_GAJI', '54000000.00', '2024-12-26', 'transfer', 2, null, 'Pembayaran honorarium karyawan & pengelola tahun 2024', 'dibukukan'],
            // 2025
            ['TRX-OPR-2025-0001', 'BEBAN_RAPAT', '8200000.00', '2025-02-08', 'tunai', 1, null, 'Penyelenggaraan Rapat Anggota Tahunan (RAT) TB 2024', 'dibukukan'],
            ['TRX-OPR-2025-0002', 'PEMBELIAN_ASET', '22000000.00', '2025-02-12', 'transfer', 2, null, 'Pembelian 1 unit Motor Operasional Koperasi', 'dibukukan'],
            ['TRX-OPR-2025-0003', 'BEBAN_SEWA', '22000000.00', '2025-03-03', 'transfer', 2, null, 'Pembayaran sewa gedung kantor koperasi tahun 2025', 'dibukukan'],
            ['TRX-OPR-2025-0004', 'BEBAN_TRANSPORTASI', '3600000.00', '2025-06-18', 'tunai', 1, null, 'Biaya operasional BBM & distribusi barang unit usaha', 'dibukukan'],
            ['TRX-OPR-2025-0005', 'PENDAPATAN_LAIN', '5400000.00', '2025-10-30', 'transfer', null, 3, 'Pendapatan bunga bank & cashback settlement QRIS Mandiri', 'dibukukan'],
            ['TRX-OPR-2025-0006', 'BEBAN_GAJI', '60000000.00', '2025-12-27', 'transfer', 2, null, 'Pembayaran honorarium karyawan & pengelola tahun 2025', 'dibukukan'],
            // 2026 (Berjalan - dibukukan, menunggu_verifikasi, draft, dibatalkan)
            ['TRX-OPR-2026-0001', 'BEBAN_RAPAT', '9500000.00', '2026-02-10', 'tunai', 1, null, 'Penyelenggaraan Rapat Anggota Tahunan (RAT) TB 2025', 'dibukukan'],
            ['TRX-OPR-2026-0002', 'PEMBELIAN_ASET', '4500000.00', '2026-02-14', 'transfer', 2, null, 'Pembelian Mesin Sealer Kemasan Otomatis Unit Usaha', 'dibukukan'],
            ['TRX-OPR-2026-0003', 'BEBAN_SEWA', '24000000.00', '2026-03-02', 'transfer', 2, null, 'Pembayaran sewa gedung kantor koperasi tahun 2026', 'dibukukan'],
            ['TRX-OPR-2026-0004', 'BEBAN_ATK', '1850000.00', '2026-04-12', 'tunai', 1, null, 'Pengadaan kertas HVS, tinta printer, dan map arsip anggota', 'dibukukan'],
            ['TRX-OPR-2026-0005', 'TRANSFER_ANTAR_KAS', '20000000.00', '2026-05-20', 'transfer', 2, 1, 'Penarikan kas dari Bank BRI untuk modal kasir layanan pinjaman', 'dibukukan'],
            ['TRX-OPR-2026-0006', 'BEBAN_GAJI', '32000000.00', '2026-06-28', 'transfer', 2, null, 'Pembayaran honorarium karyawan semester I 2026', 'dibukukan'],
            ['TRX-OPR-2026-0007', 'PENDAPATAN_LAIN', '4100000.00', '2026-08-31', 'transfer', null, 2, 'Pendapatan jasa giro bank & administrasi kemitraan UMKM', 'dibukukan'],
            ['TRX-OPR-2026-0008', 'BEBAN_TRANSPORTASI', '1450000.00', '2026-10-18', 'tunai', 1, null, 'Klaim biaya kunjungan penagihan & survei anggota (Menunggu Verifikasi)', 'menunggu_verifikasi'],
            ['TRX-OPR-2026-0009', 'BEBAN_ATK', '950000.00', '2026-10-25', 'tunai', 1, null, 'Draft pengajuan pembelian perlengkapan kantor bulan November', 'draft'],
            ['TRX-OPR-2026-0010', 'BEBAN_LAINNYA', '1200000.00', '2026-07-15', 'tunai', 1, null, 'Pengajuan duplikat biaya konsumsi rapat (Dibatalkan)', 'dibatalkan'],
        ];

        foreach ($operationalTx as [$no, $katKode, $nominal, $date, $metode, $asal, $tujuan, $desc, $status]) {
            $currentFinId = $finId++;
            $katId = $categories[$katKode] ?? ($categories['BEBAN_LAINNYA'] ?? 28);
            $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
                'id_transaksi_keuangan' => $currentFinId,
                'nomor_transaksi' => $no,
                'id_kategori_transaksi' => $katId,
                'nominal' => $nominal,
                'tanggal_transaksi' => $date,
                'metode_pembayaran' => $metode,
                'id_akun_kas_asal' => $asal,
                'id_akun_kas_tujuan' => $tujuan,
                'referensi_modul' => 'operasional',
                'referensi_id' => null,
                'deskripsi' => $desc,
                'status' => $status,
                'dicatat_oleh' => $bendaharaId,
                'diverifikasi_oleh' => $status === 'dibukukan' ? $ketuaId : null,
                'diverifikasi_pada' => $status === 'dibukukan' ? ($date . ' 16:00:00') : null,
                'created_at' => $date . ' 10:00:00',
                'updated_at' => $date . ' 16:00:00',
            ]);
        }

        // 9. Periode Akuntansi (2023 CLOSED, 2024 CLOSED, 2025 CLOSED, 2026 OPEN)
        $periods = [
            1 => ['Tahun Buku 2023', '2023-01-01', '2023-12-31', 'CLOSED', $ketuaId, '2024-01-15 17:00:00'],
            2 => ['Tahun Buku 2024', '2024-01-01', '2024-12-31', 'CLOSED', $ketuaId, '2025-01-15 17:00:00'],
            3 => ['Tahun Buku 2025', '2025-01-01', '2025-12-31', 'CLOSED', $ketuaId, '2026-01-15 17:00:00'],
            4 => ['Tahun Buku 2026', '2026-01-01', '2026-12-31', 'OPEN', null, null],
        ];

        foreach ($periods as $id => [$name, $start, $end, $status, $closedBy, $closedAt]) {
            $this->putById('accounting_periods', 'id', [
                'id' => $id,
                'name' => $name,
                'start_date' => $start,
                'end_date' => $end,
                'status' => $status,
                'closed_by' => $closedBy,
                'closed_at' => $closedAt,
                'created_at' => $start . ' 08:00:00',
                'updated_at' => $closedAt ?? ($start . ' 08:00:00'),
            ]);
        }

        // 10. Jurnal Umum (General Journals & Lines) Seimbang (Debit == Credit) Lintas 2023 - 2026
        // Mencakup tipe: OPENING_BALANCE, TRANSACTION, DEPRECIATION, ADJUSTMENT, CORRECTION
        // Mencakup status: POSTED, DRAFT, CANCELLED
        $journals = [
            // === PERIODE 1: TAHUN BUKU 2023 ===
            [
                'id' => 1,
                'number' => 'JRN-20230101-0001',
                'period' => 1,
                'date' => '2023-01-01',
                'type' => 'OPENING_BALANCE',
                'description' => 'Pencatatan saldo awal pembukuan Koperasi Tahun Buku 2023',
                'status' => 'POSTED',
                'lines' => [
                    ['1101', 'Saldo awal Kas Tunai Kantor', 100000000.00, 0.00],
                    ['1102', 'Saldo awal Rekening Bank Koperasi', 650000000.00, 0.00],
                    ['1301', 'Saldo awal Persediaan Barang Unit Usaha', 50000000.00, 0.00],
                    ['3101', 'Modal awal Simpanan Pokok Anggota Pendiri', 0.00, 150000000.00],
                    ['3102', 'Modal awal Simpanan Wajib Anggota', 0.00, 200000000.00],
                    ['3201', 'Cadangan Umum & Modal Awal Koperasi', 0.00, 450000000.00],
                ],
            ],
            [
                'id' => 2,
                'number' => 'JRN-20230115-0002',
                'period' => 1,
                'date' => '2023-01-15',
                'type' => 'TRANSACTION',
                'description' => 'Pembelian 3 unit Laptop Administrasi & 2 Printer Multifungsi',
                'status' => 'POSTED',
                'lines' => [
                    ['1401', 'Perolehan aset inventaris kantor 2023', 30000000.00, 0.00],
                    ['1102', 'Pembayaran via Bank BRI Koperasi', 0.00, 30000000.00],
                ],
            ],
            [
                'id' => 3,
                'number' => 'JRN-20230630-0003',
                'period' => 1,
                'date' => '2023-06-30',
                'type' => 'TRANSACTION',
                'description' => 'Rekapitulasi setoran simpanan anggota & penyaluran pinjaman Semester I 2023',
                'status' => 'POSTED',
                'lines' => [
                    ['1102', 'Penerimaan bersih simpanan & angsuran di Bank', 48500000.00, 0.00],
                    ['1201', 'Piutang pinjaman anggota berjalan 2023', 32000000.00, 0.00],
                    ['3101', 'Tambahan Simpanan Pokok anggota 2023', 0.00, 18000000.00],
                    ['3102', 'Tambahan Simpanan Wajib anggota 2023', 0.00, 24500000.00],
                    ['2103', 'Tambahan Simpanan Sukarela anggota 2023', 0.00, 16000000.00],
                    ['4201', 'Pendapatan jasa pinjaman anggota 2023', 0.00, 22000000.00],
                ],
            ],
            [
                'id' => 4,
                'number' => 'JRN-20231130-0004',
                'period' => 1,
                'date' => '2023-11-30',
                'type' => 'TRANSACTION',
                'description' => 'Rekapitulasi penjualan unit usaha, HPP, dan beban operasional 2023',
                'status' => 'POSTED',
                'lines' => [
                    ['1101', 'Penerimaan kas penjualan unit usaha 2023', 96000000.00, 0.00],
                    ['5101', 'Harga Pokok Penjualan sembako 2023', 68000000.00, 0.00],
                    ['6104', 'Beban honorarium karyawan tahun 2023', 48000000.00, 0.00],
                    ['6107', 'Beban sewa kantor tahun 2023', 18000000.00, 0.00],
                    ['6105', 'Beban legalitas akta perubahan AD/ART', 4500000.00, 0.00],
                    ['4101', 'Pendapatan penjualan barang unit usaha 2023', 0.00, 96000000.00],
                    ['1301', 'Penurunan persediaan atas penjualan 2023', 0.00, 68000000.00],
                    ['1102', 'Pengeluaran bank untuk beban operasional 2023', 0.00, 70500000.00],
                ],
            ],
            [
                'id' => 5,
                'number' => 'JRN-20231231-0005',
                'period' => 1,
                'date' => '2023-12-31',
                'type' => 'DEPRECIATION',
                'description' => 'Beban penyusutan aset tetap inventaris kantor Tahun Buku 2023',
                'status' => 'POSTED',
                'lines' => [
                    ['6108', 'Beban penyusutan peralatan & inventaris 2023', 7600000.00, 0.00],
                    ['1402', 'Akumulasi penyusutan inventaris kantor 2023', 0.00, 7600000.00],
                ],
            ],

            // === PERIODE 2: TAHUN BUKU 2024 ===
            [
                'id' => 6,
                'number' => 'JRN-20240210-0001',
                'period' => 2,
                'date' => '2024-02-10',
                'type' => 'TRANSACTION',
                'description' => 'Pelaksanaan RAT Tahun Buku 2023 & pembelian inventaris gudang 2024',
                'status' => 'POSTED',
                'lines' => [
                    ['6106', 'Beban penyelenggaraan RAT TB 2023', 6500000.00, 0.00],
                    ['1401', 'Pembelian Rak Gudang, Timbangan Digital & Mesin POS', 12000000.00, 0.00],
                    ['1101', 'Pembayaran tunai konsumsi & perlengkapan RAT', 0.00, 6500000.00],
                    ['1102', 'Pembayaran transfer pengadaan inventaris 2024', 0.00, 12000000.00],
                ],
            ],
            [
                'id' => 7,
                'number' => 'JRN-20240715-0002',
                'period' => 2,
                'date' => '2024-07-15',
                'type' => 'TRANSACTION',
                'description' => 'Aktivitas penghimpunan simpanan & penyaluran pinjaman anggota Tahun 2024',
                'status' => 'POSTED',
                'lines' => [
                    ['1102', 'Penerimaan bersih kas bank simpanan & jasa pinjaman 2024', 112000000.00, 0.00],
                    ['1201', 'Kenaikan bersih piutang pinjaman anggota 2024', 45000000.00, 0.00],
                    ['3101', 'Setoran Simpanan Pokok anggota baru 2024', 0.00, 22000000.00],
                    ['3102', 'Setoran Simpanan Wajib anggota 2024', 0.00, 38000000.00],
                    ['2103', 'Setoran Simpanan Sukarela, THR & Qurban 2024', 0.00, 29000000.00],
                    ['4201', 'Pendapatan jasa pinjaman & administrasi 2024', 0.00, 68000000.00],
                ],
            ],
            [
                'id' => 8,
                'number' => 'JRN-20241128-0003',
                'period' => 2,
                'date' => '2024-11-28',
                'type' => 'TRANSACTION',
                'description' => 'Rekapitulasi transaksi Unit Usaha Sembako & Beban Operasional 2024',
                'status' => 'POSTED',
                'lines' => [
                    ['1101', 'Penerimaan penjualan unit usaha 2024', 262000000.00, 0.00],
                    ['1301', 'Penambahan stok persediaan barang dagangan 2024', 25000000.00, 0.00],
                    ['5101', 'Harga Pokok Penjualan barang dagangan 2024', 165000000.00, 0.00],
                    ['6104', 'Beban honorarium karyawan tahun 2024', 54000000.00, 0.00],
                    ['6107', 'Beban sewa gedung kantor tahun 2024', 20000000.00, 0.00],
                    ['6103', 'Beban ATK & cetakan koperasi 2024', 2400000.00, 0.00],
                    ['7101', 'Beban Pajak Penghasilan Badan 2024', 12000000.00, 0.00],
                    ['4101', 'Pendapatan penjualan unit usaha 2024', 0.00, 262000000.00],
                    ['1102', 'Pengeluaran bank pembelian stok & beban usaha 2024', 0.00, 278400000.00],
                ],
            ],
            [
                'id' => 9,
                'number' => 'JRN-20241231-0004',
                'period' => 2,
                'date' => '2024-12-31',
                'type' => 'DEPRECIATION',
                'description' => 'Beban penyusutan aset tetap inventaris Tahun Buku 2024',
                'status' => 'POSTED',
                'lines' => [
                    ['6108', 'Beban penyusutan peralatan & inventaris 2024', 9550000.00, 0.00],
                    ['1402', 'Akumulasi penyusutan inventaris kantor 2024', 0.00, 9550000.00],
                ],
            ],

            // === PERIODE 3: TAHUN BUKU 2025 ===
            [
                'id' => 10,
                'number' => 'JRN-20250212-0001',
                'period' => 3,
                'date' => '2025-02-12',
                'type' => 'TRANSACTION',
                'description' => 'Pembelian Motor Operasional & Brankas Besi Kantor Tahun 2025',
                'status' => 'POSTED',
                'lines' => [
                    ['1401', 'Perolehan Motor Operasional & Brankas Tahan Api', 28000000.00, 0.00],
                    ['1102', 'Pembayaran pengadaan aset via Bank BRI', 0.00, 28000000.00],
                ],
            ],
            [
                'id' => 11,
                'number' => 'JRN-20250630-0002',
                'period' => 3,
                'date' => '2025-06-30',
                'type' => 'TRANSACTION',
                'description' => 'Penghimpunan Simpanan Pokok, Wajib, Sukarela, THR, Qurban & Pinjaman 2025',
                'status' => 'POSTED',
                'lines' => [
                    ['1102', 'Penerimaan simpanan & angsuran pinjaman via Bank 2025', 165000000.00, 0.00],
                    ['1201', 'Penyaluran piutang pinjaman anggota bersih 2025', 60000000.00, 0.00],
                    ['3101', 'Setoran Simpanan Pokok anggota 2025', 0.00, 28000000.00],
                    ['3102', 'Setoran Simpanan Wajib anggota 2025', 0.00, 52000000.00],
                    ['2103', 'Setoran Simpanan Sukarela, THR & Qurban 2025', 0.00, 35000000.00],
                    ['4201', 'Pendapatan jasa pinjaman anggota 2025', 0.00, 110000000.00],
                ],
            ],
            [
                'id' => 12,
                'number' => 'JRN-20251130-0003',
                'period' => 3,
                'date' => '2025-11-30',
                'type' => 'TRANSACTION',
                'description' => 'Rekapitulasi Penjualan Unit Usaha, Pendapatan Bunga Bank & Beban Usaha 2025',
                'status' => 'POSTED',
                'lines' => [
                    ['1101', 'Penerimaan penjualan tunai unit usaha 2025', 369600000.00, 0.00],
                    ['1102', 'Penerimaan bunga bank & settlement QRIS 2025', 5400000.00, 0.00],
                    ['5101', 'Harga Pokok Penjualan barang unit usaha 2025', 228000000.00, 0.00],
                    ['6104', 'Beban honorarium karyawan tahun 2025', 60000000.00, 0.00],
                    ['6107', 'Beban sewa gedung kantor tahun 2025', 22000000.00, 0.00],
                    ['6106', 'Beban penyelenggaraan RAT TB 2024', 8200000.00, 0.00],
                    ['6102', 'Beban transportasi & distribusi unit usaha 2025', 3600000.00, 0.00],
                    ['7101', 'Beban Pajak Penghasilan Badan 2025', 18000000.00, 0.00],
                    ['4101', 'Pendapatan penjualan barang unit usaha 2025', 0.00, 369600000.00],
                    ['4202', 'Pendapatan bunga bank & jasa giro 2025', 0.00, 5400000.00],
                    ['1301', 'Pengurangan persediaan atas HPP 2025', 0.00, 28000000.00],
                    ['1102', 'Pengeluaran bank untuk restock persediaan & beban 2025', 0.00, 311800000.00],
                ],
            ],
            [
                'id' => 13,
                'number' => 'JRN-20251231-0004',
                'period' => 3,
                'date' => '2025-12-31',
                'type' => 'DEPRECIATION',
                'description' => 'Beban penyusutan aset tetap inventaris & kendaraan Tahun Buku 2025',
                'status' => 'POSTED',
                'lines' => [
                    ['6108', 'Beban penyusutan peralatan & kendaraan 2025', 12900000.00, 0.00],
                    ['1402', 'Akumulasi penyusutan inventaris kantor 2025', 0.00, 12900000.00],
                ],
            ],
            [
                'id' => 14,
                'number' => 'JRN-20251231-0005',
                'period' => 3,
                'date' => '2025-12-31',
                'type' => 'ADJUSTMENT',
                'description' => 'Penetapan alokasi SHU Tahun Buku 2025 sesuai AD/ART Notaris (RAT-2026-001)',
                'status' => 'POSTED',
                'lines' => [
                    ['3401', 'Distribusi SHU Tahun Buku 2025 setelah pajak', 342000000.00, 0.00],
                    ['3201', 'Alokasi Dana Cadangan Koperasi (20%)', 0.00, 68400000.00],
                    ['2101', 'Alokasi Hak SHU Anggota (50%), Pengurus/Pengawas (15%) & Karyawan (5%)', 0.00, 239400000.00],
                    ['3302', 'Alokasi Dana Sosial Koperasi (5%)', 0.00, 17100000.00],
                    ['3301', 'Alokasi Dana Pendidikan Koperasi (2,5%)', 0.00, 8550000.00],
                    ['3303', 'Alokasi Dana Pembangunan Wilayah Kerja (2,5%)', 0.00, 8550000.00],
                ],
            ],

            // === PERIODE 4: TAHUN BUKU 2026 (OPEN - BERJALAN) ===
            [
                'id' => 15,
                'number' => 'JRN-20260214-0001',
                'period' => 4,
                'date' => '2026-02-14',
                'type' => 'TRANSACTION',
                'description' => 'Pelaksanaan RAT TB 2025 & Pembelian Mesin Sealer Kemasan Otomatis',
                'status' => 'POSTED',
                'lines' => [
                    ['6106', 'Beban penyelenggaraan RAT Tahun Buku 2025', 9500000.00, 0.00],
                    ['1401', 'Pembelian Mesin Sealer Kemasan Otomatis', 4500000.00, 0.00],
                    ['1101', 'Pembayaran tunai kegiatan RAT TB 2025', 0.00, 9500000.00],
                    ['1102', 'Pembayaran transfer Mesin Sealer Kemasan', 0.00, 4500000.00],
                ],
            ],
            [
                'id' => 16,
                'number' => 'JRN-20260320-0002',
                'period' => 4,
                'date' => '2026-03-20',
                'type' => 'TRANSACTION',
                'description' => 'Pembayaran distribusi SHU Tahun Buku 2025 kepada anggota & potongan PPh Final',
                'status' => 'POSTED',
                'lines' => [
                    ['2101', 'Realisasi pembayaran kewajiban SHU anggota TB 2025', 18500000.00, 0.00],
                    ['1102', 'Transfer pencairan SHU bersih ke rekening anggota', 0.00, 16650000.00],
                    ['2102', 'Potongan PPh Pasal 4 ayat (2) atas SHU anggota', 0.00, 1850000.00],
                ],
            ],
            [
                'id' => 17,
                'number' => 'JRN-20260630-0003',
                'period' => 4,
                'date' => '2026-06-30',
                'type' => 'TRANSACTION',
                'description' => 'Rekapitulasi Simpanan Pokok Estafet, Wajib, Sukarela, THR, Qurban & Pinjaman 2026',
                'status' => 'POSTED',
                'lines' => [
                    ['1102', 'Penerimaan bersih simpanan & angsuran di Bank 2026', 142000000.00, 0.00],
                    ['1201', 'Penyaluran piutang pinjaman anggota baru 2026', 48000000.00, 0.00],
                    ['3101', 'Setoran Simpanan Pokok anggota baru & cicilan level 2026', 0.00, 26000000.00],
                    ['3102', 'Setoran Simpanan Wajib anggota 2026', 0.00, 44000000.00],
                    ['2103', 'Setoran Simpanan Sukarela, THR & Qurban 2026', 0.00, 32000000.00],
                    ['4201', 'Pendapatan jasa pinjaman anggota berjalan 2026', 0.00, 88000000.00],
                ],
            ],
            [
                'id' => 18,
                'number' => 'JRN-20260930-0004',
                'period' => 4,
                'date' => '2026-09-30',
                'type' => 'TRANSACTION',
                'description' => 'Rekapitulasi Penjualan Unit Usaha, Pembelian AC Ruang Pelayanan & Beban 2026',
                'status' => 'POSTED',
                'lines' => [
                    ['1101', 'Penerimaan penjualan tunai unit usaha s.d. Q3 2026', 298000000.00, 0.00],
                    ['1102', 'Pendapatan bunga bank & jasa giro 2026', 4100000.00, 0.00],
                    ['1401', 'Pembelian AC Split Ruang Pelayanan 1.5 PK', 5000000.00, 0.00],
                    ['5101', 'Harga Pokok Penjualan barang unit usaha 2026', 182000000.00, 0.00],
                    ['6104', 'Beban honorarium karyawan semester I 2026', 32000000.00, 0.00],
                    ['6107', 'Beban sewa gedung kantor tahun 2026', 24000000.00, 0.00],
                    ['6103', 'Beban ATK & perlengkapan pelayanan 2026', 1850000.00, 0.00],
                    ['4101', 'Pendapatan penjualan barang unit usaha 2026', 0.00, 298000000.00],
                    ['4202', 'Pendapatan bunga bank & kemitraan 2026', 0.00, 4100000.00],
                    ['1102', 'Pengeluaran bank untuk pembelian stok, aset & beban 2026', 0.00, 244850000.00],
                ],
            ],
            // Jurnal yang dibatalkan (CANCELLED) + Jurnal Pembalik (CORRECTION) sesuai aturan audit
            [
                'id' => 19,
                'number' => 'JRN-20260715-0005',
                'period' => 4,
                'date' => '2026-07-15',
                'type' => 'TRANSACTION',
                'description' => 'Pencatatan biaya administrasi bank salah nominal (Dibatalkan dengan Pembalik)',
                'status' => 'CANCELLED',
                'cancelled_by' => $bendaharaId,
                'cancelled_at' => '2026-07-16 09:30:00',
                'cancellation_reason' => 'Salah input nominal biaya admin bulanan; dikoreksi melalui jurnal pembalik JRN-20260716-0006.',
                'lines' => [
                    ['6101', 'Biaya administrasi rekening bank', 1200000.00, 0.00],
                    ['1102', 'Potongan saldo rekening bank', 0.00, 1200000.00],
                ],
            ],
            [
                'id' => 20,
                'number' => 'JRN-20260716-0006',
                'period' => 4,
                'date' => '2026-07-16',
                'type' => 'CORRECTION',
                'description' => 'Pembalik atas JRN-20260715-0005: Salah input nominal biaya admin bulanan',
                'status' => 'POSTED',
                'reversal_of_id' => 19,
                'lines' => [
                    ['1102', 'Pembalik potongan saldo rekening bank', 1200000.00, 0.00],
                    ['6101', 'Pembalik biaya administrasi rekening bank', 0.00, 1200000.00],
                ],
            ],
            // Jurnal DRAFT pada periode 2026 untuk simulasi tombol Posting / Edit / Batal di UI
            [
                'id' => 21,
                'number' => 'JRN-20261028-0007',
                'period' => 4,
                'date' => '2026-10-28',
                'type' => 'ADJUSTMENT',
                'description' => 'Draft penyesuaian beban penyusutan kuartal berjalan Oktober 2026 (Siap Posting)',
                'status' => 'DRAFT',
                'lines' => [
                    ['6108', 'Estimasi beban penyusutan peralatan Oktober 2026', 1150000.00, 0.00],
                    ['1402', 'Akumulasi penyusutan inventaris kantor', 0.00, 1150000.00],
                ],
            ],
            [
                'id' => 22,
                'number' => 'JRN-20261029-0008',
                'period' => 4,
                'date' => '2026-10-29',
                'type' => 'TRANSACTION',
                'description' => 'Draft pencatatan klaim biaya transportasi survei lapangan Oktober 2026',
                'status' => 'DRAFT',
                'lines' => [
                    ['6102', 'Biaya transportasi survei pinjaman anggota', 1450000.00, 0.00],
                    ['1101', 'Pengeluaran kas tunai operasional', 0.00, 1450000.00],
                ],
            ],
        ];

        $lineId = 1;
        foreach ($journals as $j) {
            $isPosted = $j['status'] === 'POSTED' || !empty($j['cancelled_at']);
            $this->putById('general_journals', 'id', [
                'id' => $j['id'],
                'number' => $j['number'],
                'accounting_period_id' => $j['period'],
                'date' => $j['date'],
                'type' => $j['type'],
                'description' => $j['description'],
                'finance_transaction_id' => null,
                'status' => $j['status'],
                'created_by' => $bendaharaId,
                'posted_by' => $isPosted ? $ketuaId : null,
                'cancelled_by' => $j['cancelled_by'] ?? null,
                'posted_at' => $isPosted ? ($j['date'] . ' 16:00:00') : null,
                'cancelled_at' => $j['cancelled_at'] ?? null,
                'cancellation_reason' => $j['cancellation_reason'] ?? null,
                'reversal_of_id' => $j['reversal_of_id'] ?? null,
                'created_at' => $j['date'] . ' 15:00:00',
                'updated_at' => $j['date'] . ' 16:00:00',
            ]);

            foreach ($j['lines'] as [$accCode, $lineDesc, $debit, $credit]) {
                $accId = $accountsByCode[$accCode] ?? null;
                if (!$accId) {
                    continue;
                }
                $this->putById('general_journal_lines', 'id', [
                    'id' => $lineId++,
                    'general_journal_id' => $j['id'],
                    'accounting_account_id' => $accId,
                    'description' => $lineDesc,
                    'debit' => number_format($debit, 2, '.', ''),
                    'credit' => number_format($credit, 2, '.', ''),
                    'member_id' => null,
                    'loan_id' => null,
                    'item_id' => null,
                    'asset_id' => null,
                    'created_at' => $j['date'] . ' 15:00:00',
                    'updated_at' => $j['date'] . ' 16:00:00',
                ]);
            }
        }

        // 11. Log Audit lintas modul & lintas tahun (2023 - 2026)
        $auditLogs = [
            [1, $adminId, 1, 'SEED_INIT', 'sistem', 'pengaturan_sistem', '1', 'Inisialisasi parameter koperasi & saldo awal Tahun Buku 2023', '2023-01-01 08:30:00'],
            [2, $sekretarisId, 6, 'VERIFIKASI_DOKUMEN', 'keanggotaan', 'anggota', '1', 'Verifikasi KTP & biodata anggota pendiri Budi Santoso (menunggu_verifikasi -> menunggu_sp)', '2023-01-09 10:00:00'],
            [3, $bendaharaId, 5, 'AKTIVASI_SP', 'simpanan', 'transaksi_simpanan', '1', 'Validasi setoran Simpanan Pokok Budi Santoso & aktivasi status keanggotaan menjadi aktif', '2023-01-10 09:30:00'],
            [4, $ketuaId, 4, 'TUTUP_BUKU', 'akuntansi', 'accounting_periods', '1', 'Penutupan Periode Akuntansi Tahun Buku 2023', '2024-01-15 17:00:00'],
            [5, $ketuaId, 4, 'SETUJUI_SHU', 'shu', 'periode_shu', '2', 'Pengesahan perhitungan & distribusi SHU Tahun Buku 2024 melalui RAT-2025-001', '2025-02-12 10:00:00'],
            [6, $sekretarisId, 6, 'NONAKTIF_ANGGOTA', 'keanggotaan', 'anggota', '15', 'Penonaktifan anggota Hendra Wijaya (status keluar karena pindah domisili)', '2025-11-30 16:00:00'],
            [7, $ketuaId, 4, 'SETUJUI_SHU', 'shu', 'periode_shu', '1', 'Pengesahan SHU Tahun Buku 2025 sesuai AD/ART Notaris (RAT-2026-001)', '2026-02-15 10:00:00'],
            [8, $sekretarisId, 6, 'VERIFIKASI_DOKUMEN', 'keanggotaan', 'anggota', '30', 'Verifikasi KTP calon anggota Nabila Putri (status menunggu_sp, menunggu setoran awal Rp100.000)', '2026-10-12 10:15:00'],
            [9, $ketuaId, 4, 'VERIFIKASI_DOKUMEN', 'keanggotaan', 'anggota', '31', 'Verifikasi KTP calon anggota Bagas Pratama oleh Ketua (status menunggu_sp)', '2026-10-14 14:20:00'],
            [10, $bendaharaId, 5, 'REVERSAL_JURNAL', 'akuntansi', 'general_journals', '19', 'Pembatalan jurnal JRN-20260715-0005 dengan jurnal pembalik JRN-20260716-0006', '2026-07-16 09:30:00'],
        ];

        foreach ($auditLogs as [$id, $userId, $roleId, $aksi, $modul, $tabel, $idData, $desc, $timestamp]) {
            $this->putById('log_audit', 'id_log_audit', [
                'id_log_audit' => $id,
                'id_pengguna' => $userId,
                'id_peran' => $roleId,
                'aksi' => $aksi,
                'modul' => $modul,
                'nama_tabel' => $tabel,
                'id_data' => $idData,
                'deskripsi' => $desc,
                'data_sebelumnya' => null,
                'data_sesudahnya' => json_encode(['status' => 'recorded', 'timestamp' => $timestamp]),
                'alamat_ip' => '127.0.0.1',
                'agen_pengguna' => 'KoperasiSeeder/2.0',
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ]);
        }

        self::syncAllSequences();
    }
}
