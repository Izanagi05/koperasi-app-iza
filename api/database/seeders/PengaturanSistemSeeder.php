<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class PengaturanSistemSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $users = DB::table('users')->pluck('id', 'email')->all();
        $adminId = $users['admin@koperasi.test'] ?? 1;
        $ketuaId = $users['ketua@koperasi.test'] ?? 2;
        $bendaharaId = $users['bendahara@koperasi.test'] ?? 3;
        $sekretarisId = $users['sekretaris@koperasi.test'] ?? 4;

        // 1. Log Audit
        $logs = [
            [1, 'login', 'sistem', 'users', (string) $adminId, 'Administrator masuk ke aplikasi.'],
            [2, 'create', 'keanggotaan', 'anggota', '13', 'Pengajuan calon anggota dibuat.'],
            [3, 'verify', 'keanggotaan', 'verifikasi_keanggotaan', '1', 'Data anggota berhasil diverifikasi.'],
            [4, 'create', 'simpanan', 'transaksi_simpanan', '1', 'Setoran simpanan pokok dicatat.'],
            [5, 'approve', 'pinjaman', 'pinjaman', '1', 'Pengajuan pinjaman disetujui.'],
            [6, 'disburse', 'pinjaman', 'pencairan_pinjaman', '1', 'Pinjaman berhasil dicairkan.'],
            [7, 'create', 'keuangan', 'transaksi_keuangan', '1', 'Transaksi keuangan dibukukan.'],
            [8, 'create', 'unitusaha', 'penjualan_barang', '1', 'Penjualan barang dicatat.'],
            [9, 'calculate', 'shu', 'periode_shu', '1', 'Perhitungan SHU tahun buku 2025 diselesaikan sesuai AD/ART Notaris.'],
            [10, 'payout', 'shu', 'pembayaran_shu', '1', 'Pembayaran SHU anggota dilakukan.'],
        ];

        foreach ($logs as [$id, $action, $module, $table, $dataId, $description]) {
            $roleId = $id === 1 ? 1 : ($id === 2 || $id === 3 ? 6 : ($id >= 5 && $id <= 6 ? 4 : 5));
            $userId = $id === 1 ? $adminId : ($roleId === 4 ? $ketuaId : ($roleId === 6 ? $sekretarisId : $bendaharaId));

            $this->putById('log_audit', 'id_log_audit', [
                'id_log_audit' => $id,
                'id_pengguna' => $userId,
                'id_peran' => $roleId,
                'aksi' => $action,
                'modul' => $module,
                'nama_tabel' => $table,
                'id_data' => $dataId,
                'deskripsi' => $description,
                'data_sebelumnya' => null,
                'data_sesudahnya' => json_encode(['demo' => true, 'aksi' => $action], JSON_UNESCAPED_UNICODE),
                'alamat_ip' => '127.0.0.1',
                'agen_pengguna' => 'Laravel Seeder / Local Development',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        // 2. Pengaturan Sistem
        $defaultLeveling = json_encode([
            [
                'level' => 0,
                'batas_simpanan_pokok' => 0,
                'label' => 'Calon Anggota',
                'deskripsi' => 'Akses dasar portal, belum memenuhi syarat keanggotaan penuh.'
            ],
            [
                'level' => 1,
                'batas_simpanan_pokok' => 100000,
                'label' => 'Anggota Tingkat 1',
                'deskripsi' => 'Hak suara awal, akses transaksi simpanan pokok dan wajib.'
            ],
            [
                'level' => 2,
                'batas_simpanan_pokok' => 500000,
                'label' => 'Anggota Tingkat 2',
                'deskripsi' => 'Hak pengajuan pinjaman reguler dan program simpanan sukarela.'
            ],
            [
                'level' => 3,
                'batas_simpanan_pokok' => 1000000,
                'label' => 'Anggota Penuh (Level 3)',
                'deskripsi' => 'Hak penuh koperasi, prioritas pinjaman, dan pembagian SHU maksimal.'
            ]
        ], JSON_UNESCAPED_UNICODE);

        $settings = [
            [1, 'nama_koperasi', 'Koperasi Sejahtera Bersama', 'teks', 'Nama resmi koperasi yang tampil pada aplikasi.'],
            [2, 'alamat_koperasi', 'Kabupaten Indramayu, Jawa Barat', 'teks', 'Alamat kantor koperasi.'],
            [3, 'email_koperasi', 'info@koperasi.test', 'teks', 'Email kontak koperasi untuk data demo.'],
            [4, 'telepon_koperasi', '0234-000000', 'teks', 'Nomor telepon kantor demo.'],
            [5, 'periode_simpanan_wajib', 'bulanan', 'teks', 'Frekuensi pembayaran simpanan wajib.'],
            [6, 'batas_pengajuan_pinjaman', '20000000', 'angka', 'Batas umum pengajuan pinjaman dalam rupiah.'],
            [7, 'verifikasi_transaksi_keuangan', 'true', 'boolean', 'Transaksi tertentu perlu verifikasi sebelum dibukukan.'],
            [8, 'mode_demo', 'true', 'boolean', 'Penanda data demo untuk lingkungan pengembangan.'],
            [9, 'aturan_level_simpanan', $defaultLeveling, 'json', 'Konfigurasi ambang batas nominal Simpanan Pokok untuk Level Akses Keanggotaan 0, 1, 2, dan 3.'],
            [10, 'pinjaman.maksimal_aktif_per_anggota', '1', 'angka', 'Batas maksimal pinjaman dengan status aktif yang dapat dimiliki oleh satu anggota sekaligus.'],
            [11, 'pinjaman.minimal_bulan_keanggotaan', '0', 'angka', 'Masa keanggotaan minimal (dalam bulan) sebelum anggota berhak mengajukan pinjaman baru.'],
            [12, 'unit_usaha.metode_hpp', 'AVERAGE', 'teks', 'Metode kalkulasi HPP dan penilaian stok unit usaha (FIFO atau AVERAGE).'],
            [13, 'aset.tanggal_cutoff_penyusutan', '12-31', 'teks', 'Tanggal cut-off tutup buku untuk perhitungan beban penyusutan inventaris aset tahunan (format MM-DD).'],
            [14, 'shu.persentase_pajak_anggota', '0.00', 'angka', 'Persentase potongan pajak PPh pasal 4 ayat 2 atas penerimaan SHU anggota (%).'],
        ];

        foreach ($settings as [$id, $key, $value, $type, $description]) {
            $this->putById('pengaturan_sistem', 'id_pengaturan', [
                'id_pengaturan' => $id,
                'kunci_pengaturan' => $key,
                'nilai_pengaturan' => $value,
                'tipe_nilai' => $type,
                'deskripsi' => $description,
                'diperbarui_oleh' => $adminId,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }
    }
}
