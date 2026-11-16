<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class AnggotaSeeder extends BaseModularSeeder
{
    public function run(): void
    {
        $members = [
            // Bergabung 2023 (Aktif Level 3 - SP Lunas 1 Juta)
            1 => ['key' => 'anggota01', 'name' => 'Andi Pratama', 'birth' => '1990-04-12', 'city' => 'Indramayu', 'job' => 'Petani', 'company' => 'Usaha Tani Pratama', 'status' => 'aktif', 'join' => '2023-01-15 09:00:00'],
            2 => ['key' => 'anggota02', 'name' => 'Rina Marlina', 'birth' => '1992-08-23', 'city' => 'Jatibarang', 'job' => 'Pedagang', 'company' => 'Warung Rina', 'status' => 'aktif', 'join' => '2023-02-10 09:30:00'],
            3 => ['key' => 'anggota03', 'name' => 'Dedi Kurniawan', 'birth' => '1987-02-15', 'city' => 'Lohbener', 'job' => 'Petani', 'company' => 'Tani Makmur', 'status' => 'aktif', 'join' => '2023-03-05 10:00:00'],
            4 => ['key' => 'anggota04', 'name' => 'Siti Nurhaliza', 'birth' => '1994-11-02', 'city' => 'Sindang', 'job' => 'Guru', 'company' => 'SD Negeri Sindang', 'status' => 'aktif', 'join' => '2023-04-12 10:15:00'],

            // Bergabung 2024 (Aktif Level 3 - SP Lunas 1 Juta)
            5 => ['key' => 'anggota05', 'name' => 'Agus Setiawan', 'birth' => '1985-06-20', 'city' => 'Kandanghaur', 'job' => 'Peternak', 'company' => 'Agus Farm', 'status' => 'aktif', 'join' => '2024-01-18 09:00:00'],
            6 => ['key' => 'anggota06', 'name' => 'Maya Puspita', 'birth' => '1995-01-18', 'city' => 'Balongan', 'job' => 'Karyawan', 'company' => 'PT Pesisir', 'status' => 'aktif', 'join' => '2024-03-22 11:00:00'],
            7 => ['key' => 'anggota07', 'name' => 'Fajar Hidayat', 'birth' => '1989-09-08', 'city' => 'Anjatan', 'job' => 'Nelayan', 'company' => 'Mandiri Bahari', 'status' => 'aktif', 'join' => '2024-06-14 09:45:00'],
            8 => ['key' => 'anggota08', 'name' => 'Lina Permata', 'birth' => '1991-03-26', 'city' => 'Krangkeng', 'job' => 'Pedagang', 'company' => 'Toko Permata', 'status' => 'aktif', 'join' => '2024-09-09 13:20:00'],

            // Bergabung 2025 (ID 9-10 Level 3, ID 11-12 Level 2 Cicilan SP)
            9 => ['key' => 'anggota09', 'name' => 'Rizki Ramadhan', 'birth' => '1996-07-14', 'city' => 'Karangampel', 'job' => 'Teknisi', 'company' => 'Bengkel Rizki', 'status' => 'aktif', 'join' => '2025-01-20 09:00:00'],
            10 => ['key' => 'anggota10', 'name' => 'Nanda Putri', 'birth' => '1993-12-05', 'city' => 'Lelea', 'job' => 'Wiraswasta', 'company' => 'Nanda Collection', 'status' => 'aktif', 'join' => '2025-03-11 10:30:00'],
            11 => ['key' => 'anggota11', 'name' => 'Yusuf Maulana', 'birth' => '1988-10-11', 'city' => 'Kroya', 'job' => 'Petani', 'company' => 'Berkah Tani', 'status' => 'aktif', 'join' => '2025-06-15 14:00:00'],
            12 => ['key' => 'anggota12', 'name' => 'Fitri Handayani', 'birth' => '1997-05-30', 'city' => 'Pasekan', 'job' => 'Karyawan', 'company' => 'CV Mina Sejahtera', 'status' => 'aktif', 'join' => '2025-08-25 09:15:00'],

            // Calon Anggota Menunggu Verifikasi Berkas (Tahun 2026)
            13 => ['key' => 'anggota13', 'name' => 'Eko Saputra', 'birth' => '1990-12-21', 'city' => 'Losarang', 'job' => 'Petani', 'company' => 'Eko Tani', 'status' => 'menunggu_verifikasi', 'join' => null],
            14 => ['key' => 'anggota14', 'name' => 'Putri Amelia', 'birth' => '1998-01-09', 'city' => 'Gantar', 'job' => 'Mahasiswa', 'company' => null, 'status' => 'menunggu_verifikasi', 'join' => null],

            // Anggota Keluar (Bergabung 2023, Keluar 2025)
            15 => ['key' => 'anggota15', 'name' => 'Rudi Hartono', 'birth' => '1982-02-17', 'city' => 'Cantigi', 'job' => 'Pedagang', 'company' => 'Rudi Jaya', 'status' => 'keluar', 'join' => '2023-05-10 09:00:00', 'left' => '2025-11-30 16:00:00'],

            // Pengurus & Pengawas (Bergabung 2023 - Level 3)
            16 => ['key' => 'ketua', 'name' => 'Budi Santoso', 'birth' => '1980-05-12', 'city' => 'Indramayu', 'job' => 'Pegawai Swasta', 'company' => 'PT Makmur Jaya', 'status' => 'aktif', 'join' => '2023-01-05 08:00:00'],
            17 => ['key' => 'bendahara', 'name' => 'Siti Rahmawati', 'birth' => '1985-08-20', 'city' => 'Lohbener', 'job' => 'Wiraswasta', 'company' => 'Toko Rahma', 'status' => 'aktif', 'join' => '2023-01-05 08:15:00'],
            18 => ['key' => 'sekretaris', 'name' => 'Dewi Anggraini', 'birth' => '1990-11-15', 'city' => 'Jatibarang', 'job' => 'Guru', 'company' => 'SMA Negeri 1', 'status' => 'aktif', 'join' => '2023-01-05 08:30:00'],
            19 => ['key' => 'pengawas', 'name' => 'Hendra Saputra', 'birth' => '1978-03-22', 'city' => 'Karangampel', 'job' => 'Pensiunan', 'company' => null, 'status' => 'aktif', 'join' => '2023-01-05 08:45:00'],

            // Bergabung 2025-2026 (Variasi Level 2 & Level 1)
            20 => ['key' => 'anggota16', 'name' => 'Arif Setiawan', 'birth' => '1991-03-15', 'city' => 'Sindang', 'job' => 'Wiraswasta', 'company' => 'Arif Mandiri', 'status' => 'aktif', 'join' => '2025-10-12 09:00:00'],
            21 => ['key' => 'anggota17', 'name' => 'Dian Permatasari', 'birth' => '1994-06-22', 'city' => 'Jatibarang', 'job' => 'Guru', 'company' => 'SD Negeri Jatibarang', 'status' => 'aktif', 'join' => '2025-11-05 10:00:00'],
            22 => ['key' => 'anggota18', 'name' => 'Wahyu Nugroho', 'birth' => '1988-09-17', 'city' => 'Lohbener', 'job' => 'Petani', 'company' => 'Wahyu Tani', 'status' => 'aktif', 'join' => '2026-01-14 09:00:00'],
            23 => ['key' => 'anggota19', 'name' => 'Intan Maharani', 'birth' => '1996-02-11', 'city' => 'Balongan', 'job' => 'Karyawan', 'company' => 'PT Indramayu Sejahtera', 'status' => 'aktif', 'join' => '2026-02-19 10:30:00'],
            24 => ['key' => 'anggota20', 'name' => 'Reza Firmansyah', 'birth' => '1992-12-03', 'city' => 'Anjatan', 'job' => 'Teknisi', 'company' => 'Reza Teknik', 'status' => 'aktif', 'join' => '2026-03-08 11:00:00'],
            25 => ['key' => 'anggota21', 'name' => 'Nur Aisyah', 'birth' => '1995-04-19', 'city' => 'Krangkeng', 'job' => 'Pedagang', 'company' => 'Toko Aisyah', 'status' => 'aktif', 'join' => '2026-04-21 09:30:00'],
            26 => ['key' => 'anggota22', 'name' => 'Bayu Prakoso', 'birth' => '1989-07-25', 'city' => 'Karangampel', 'job' => 'Peternak', 'company' => 'Bayu Farm', 'status' => 'aktif', 'join' => '2026-05-16 14:00:00'],

            // Calon Anggota berbagai tahapan estafet (2026)
            27 => ['key' => 'calon01', 'name' => 'Rizal Maulana', 'birth' => '1993-05-12', 'city' => 'Indramayu', 'job' => 'Karyawan', 'company' => 'CV Rizal Jaya', 'status' => 'menunggu_verifikasi', 'join' => null],
            28 => ['key' => 'calon02', 'name' => 'Citra Lestari', 'birth' => '1997-08-21', 'city' => 'Sindang', 'job' => 'Mahasiswa', 'company' => null, 'status' => 'menunggu_verifikasi', 'join' => null],
            29 => ['key' => 'calon03', 'name' => 'Ilham Maulana', 'birth' => '1990-01-17', 'city' => 'Jatibarang', 'job' => 'Pedagang', 'company' => 'Warung Ilham', 'status' => 'menunggu_verifikasi', 'join' => null],

            // Sudah diverifikasi Sekretaris/Ketua -> menunggu_sp (role user tetap calon_anggota!)
            // ID 30 & 31 sudah upload bukti SP Rp100k (status='menunggu'), siap diklik Terima oleh Bendahara/Ketua!
            // ID 32 belum upload bukti SP (siap disimulasikan bayar offline di kantor atau upload dari akun calon06)
            30 => ['key' => 'calon04', 'name' => 'Desi Anggraini', 'birth' => '1995-10-06', 'city' => 'Lohbener', 'job' => 'Guru', 'company' => 'SD Negeri Lohbener', 'status' => 'menunggu_sp', 'join' => null],
            31 => ['key' => 'calon05', 'name' => 'Rian Kurniawan', 'birth' => '1992-04-28', 'city' => 'Kandanghaur', 'job' => 'Nelayan', 'company' => 'Usaha Nelayan Rian', 'status' => 'menunggu_sp', 'join' => null],
            32 => ['key' => 'calon06', 'name' => 'Vina Oktaviani', 'birth' => '1998-07-13', 'city' => 'Balongan', 'job' => 'Karyawan', 'company' => 'PT Pesisir', 'status' => 'menunggu_sp', 'join' => null],

            // Diminta revisi berkas KTP oleh Sekretaris
            33 => ['key' => 'calon07', 'name' => 'Taufik Hidayat', 'birth' => '1991-11-09', 'city' => 'Anjatan', 'job' => 'Petani', 'company' => 'Taufik Tani', 'status' => 'menunggu_revisi', 'join' => null],
        ];

        $usersByEmail = DB::table('users')->pluck('id', 'email')->all();

        foreach ($members as $id => $member) {
            $status = $member['status'];
            $activeAt = $member['join'];
            $leftAt = $member['left'] ?? null;

            $email = $member['key'] . '@koperasi.test';
            $userId = $usersByEmail[$email] ?? null;

            $isCalon = in_array($status, ['menunggu_verifikasi', 'menunggu_sp', 'menunggu_revisi'], true);
            $nomorRegister = sprintf('REG-202610-%04d', $id);
            $nomorAnggota = $isCalon ? $nomorRegister : sprintf('ANG-202610-%04d', $id);
            $createdAt = $activeAt ?? sprintf('2026-10-%02d 09:00:00', ($id % 25) + 1);

            $this->putById('anggota', 'id_anggota', [
                'id_anggota' => $id,
                'id_pengguna' => $userId,
                'nomor_anggota' => $nomorAnggota,
                'nomor_register' => $nomorRegister,
                'nama_lengkap' => $member['name'],
                'nik' => sprintf('321200%010d', $id),
                'foto_ktp' => 'ktp/sample-ktp-' . $id . '.jpg',
                'tempat_lahir' => $member['city'],
                'tanggal_lahir' => $member['birth'],
                'jenis_kelamin' => in_array($id, [2, 4, 6, 8, 10, 12, 14, 17, 18, 21, 23, 25, 28, 30, 32], true) ? 'perempuan' : 'laki-laki',
                'alamat' => 'Desa ' . $member['city'] . ', Kabupaten Indramayu',
                'nomor_telepon' => sprintf('0812%08d', 10000000 + $id),
                'email' => $email,
                'pekerjaan' => $member['job'],
                'nama_perusahaan' => $member['company'],
                'jabatan' => $id === 1 ? 'Koordinator Kelompok Tani' : ($id === 16 ? 'Ketua Koperasi' : ($id === 17 ? 'Bendahara Koperasi' : ($id === 18 ? 'Sekretaris Koperasi' : null))),
                'alamat_pekerjaan' => $member['company'] ? 'Kabupaten Indramayu' : null,
                'status_keanggotaan' => $status,
                'diaktifkan_pada' => $activeAt,
                'dinonaktifkan_pada' => $leftAt,
                'created_at' => $createdAt,
                'updated_at' => $leftAt ?? $createdAt,
            ]);
        }
    }
}
