<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Tambah kolom pada tabel jenis_simpanan
        Schema::table('jenis_simpanan', function (Blueprint $table) {
            if (!Schema::hasColumn('jenis_simpanan', 'minimal_setoran')) {
                $table->decimal('minimal_setoran', 18, 2)->default(1000.00)->after('nominal_standar');
            }
            if (!Schema::hasColumn('jenis_simpanan', 'bisa_ditarik')) {
                $table->boolean('bisa_ditarik')->default(false)->after('wajib_dibayar');
            }
        });

        // Update default data awal jenis_simpanan
        DB::table('jenis_simpanan')->where('kode', 'POKOK')->update([
            'minimal_setoran' => 5000.00,
            'bisa_ditarik' => false,
        ]);
        DB::table('jenis_simpanan')->where('kode', 'WAJIB')->update([
            'minimal_setoran' => 10000.00,
            'bisa_ditarik' => false,
        ]);
        DB::table('jenis_simpanan')->where('kode', 'SUKARELA')->update([
            'minimal_setoran' => 5000.00,
            'bisa_ditarik' => true,
        ]);
        DB::table('jenis_simpanan')->where('kode', 'THR')->update([
            'minimal_setoran' => 10000.00,
            'bisa_ditarik' => true,
        ]);
        DB::table('jenis_simpanan')->where('kode', 'QURBAN')->update([
            'minimal_setoran' => 10000.00,
            'bisa_ditarik' => true,
        ]);

        // 2. Tambah kolom pada tabel jenis_pinjaman
        Schema::table('jenis_pinjaman', function (Blueprint $table) {
            if (!Schema::hasColumn('jenis_pinjaman', 'minimal_tenor')) {
                $table->unsignedSmallInteger('minimal_tenor')->default(1)->after('periode_biaya_bulan');
            }
            if (!Schema::hasColumn('jenis_pinjaman', 'maksimal_tenor')) {
                $table->unsignedSmallInteger('maksimal_tenor')->default(12)->after('minimal_tenor');
            }
            if (!Schema::hasColumn('jenis_pinjaman', 'persentase_jasa')) {
                $table->decimal('persentase_jasa', 5, 2)->default(0.00)->after('maksimal_tenor');
            }
            if (!Schema::hasColumn('jenis_pinjaman', 'denda_keterlambatan')) {
                $table->decimal('denda_keterlambatan', 18, 2)->default(0.00)->after('persentase_jasa');
            }
        });

        // Update default data awal jenis_pinjaman
        DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', 1)->update([
            'minimal_tenor' => 1,
            'maksimal_tenor' => 12,
            'persentase_jasa' => 1.00,
            'denda_keterlambatan' => 0.00,
        ]);
        DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', 2)->update([
            'minimal_tenor' => 1,
            'maksimal_tenor' => 24,
            'persentase_jasa' => 1.50,
            'denda_keterlambatan' => 0.00,
        ]);
        DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', 3)->update([
            'minimal_tenor' => 3,
            'maksimal_tenor' => 36,
            'persentase_jasa' => 1.25,
            'denda_keterlambatan' => 10000.00,
        ]);
        DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', 4)->update([
            'minimal_tenor' => 1,
            'maksimal_tenor' => 6,
            'persentase_jasa' => 0.50,
            'denda_keterlambatan' => 0.00,
        ]);

        // 3. Tambahkan default kunci pengaturan_sistem yang belum ada
        $now = now();
        $adminUser = DB::table('users')->orderBy('id')->first();
        $adminId = $adminUser ? $adminUser->id : 1;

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

        $systemSettings = [
            [
                'kunci_pengaturan' => 'aturan_level_simpanan',
                'nilai_pengaturan' => $defaultLeveling,
                'tipe_nilai' => 'json',
                'deskripsi' => 'Konfigurasi ambang batas nominal Simpanan Pokok untuk Level Akses Keanggotaan 0, 1, 2, dan 3.',
            ],
            [
                'kunci_pengaturan' => 'pinjaman.maksimal_aktif_per_anggota',
                'nilai_pengaturan' => '1',
                'tipe_nilai' => 'angka',
                'deskripsi' => 'Batas maksimal pinjaman dengan status aktif yang dapat dimiliki oleh satu anggota sekaligus.',
            ],
            [
                'kunci_pengaturan' => 'pinjaman.minimal_bulan_keanggotaan',
                'nilai_pengaturan' => '0',
                'tipe_nilai' => 'angka',
                'deskripsi' => 'Masa keanggotaan minimal (dalam bulan) sebelum anggota berhak mengajukan pinjaman baru.',
            ],
            [
                'kunci_pengaturan' => 'unit_usaha.metode_hpp',
                'nilai_pengaturan' => 'AVERAGE',
                'tipe_nilai' => 'teks',
                'deskripsi' => 'Metode kalkulasi HPP dan penilaian stok unit usaha (FIFO atau AVERAGE).',
            ],
            [
                'kunci_pengaturan' => 'aset.tanggal_cutoff_penyusutan',
                'nilai_pengaturan' => '12-31',
                'tipe_nilai' => 'teks',
                'deskripsi' => 'Tanggal cut-off tutup buku untuk perhitungan beban penyusutan inventaris aset tahunan (format MM-DD).',
            ],
            [
                'kunci_pengaturan' => 'shu.persentase_pajak_anggota',
                'nilai_pengaturan' => '0.00',
                'tipe_nilai' => 'angka',
                'deskripsi' => 'Persentase potongan pajak PPh pasal 4 ayat 2 atas penerimaan SHU anggota (%).',
            ],
        ];

        foreach ($systemSettings as $item) {
            $existing = DB::table('pengaturan_sistem')->where('kunci_pengaturan', $item['kunci_pengaturan'])->first();
            if (!$existing) {
                DB::table('pengaturan_sistem')->insert([
                    'kunci_pengaturan' => $item['kunci_pengaturan'],
                    'nilai_pengaturan' => $item['nilai_pengaturan'],
                    'tipe_nilai' => $item['tipe_nilai'],
                    'deskripsi' => $item['deskripsi'],
                    'diperbarui_oleh' => $adminId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        // Sinkronisasi sequence PostgreSQL jika driver pgsql
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("SELECT setval(pg_get_serial_sequence('pengaturan_sistem', 'id_pengaturan'), COALESCE((SELECT MAX(id_pengaturan) FROM pengaturan_sistem), 1))");
        }
    }

    public function down(): void
    {
        Schema::table('jenis_simpanan', function (Blueprint $table) {
            if (Schema::hasColumn('jenis_simpanan', 'minimal_setoran')) {
                $table->dropColumn('minimal_setoran');
            }
            if (Schema::hasColumn('jenis_simpanan', 'bisa_ditarik')) {
                $table->dropColumn('bisa_ditarik');
            }
        });

        Schema::table('jenis_pinjaman', function (Blueprint $table) {
            $cols = ['minimal_tenor', 'maksimal_tenor', 'persentase_jasa', 'denda_keterlambatan'];
            foreach ($cols as $col) {
                if (Schema::hasColumn('jenis_pinjaman', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        DB::table('pengaturan_sistem')->whereIn('kunci_pengaturan', [
            'aturan_level_simpanan',
            'pinjaman.maksimal_aktif_per_anggota',
            'pinjaman.minimal_bulan_keanggotaan',
            'unit_usaha.metode_hpp',
            'aset.tanggal_cutoff_penyusutan',
            'shu.persentase_pajak_anggota',
        ])->delete();
    }
};
