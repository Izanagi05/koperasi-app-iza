<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Reproducible demo dataset for the cooperative management application.
 *
 * Intended for local/development databases. It uses stable sample IDs for the
 * koperasi tables and upserts demo users by their .test email addresses.
 */
class KoperasiDemoSeeder extends Seeder
{
    private const CREATED_AT = '2026-10-01 09:00:00';
    private const UPDATED_AT = '2026-10-01 09:00:00';

    public function run(): void
    {
        DB::transaction(function (): void {
            $roles = $this->seedRoles();
            $users = $this->seedUsers();

            $this->seedPermissionsAndRoleAssignments($roles);
            $members = $this->seedMembers($users);

            // $this->seedMembershipVerifications($users);

            $this->seedCashAccounts();
            $this->seedFinancialCategories();
            $this->seedSavingsTypes();
            $this->seedSavingsAccounts();

            $savingsTransactions = $this->buildSavingsTransactions($users);
            $loanPlan = $this->buildLoanPlan($users);
            $businessPlan = $this->buildBusinessPlan($users);

            $this->seedFinancialTransactions(
                $users,
                $savingsTransactions,
                $loanPlan,
                $businessPlan
            );

            $this->seedSavingsTransactions($savingsTransactions);
            $this->seedLoanData($loanPlan, $users);
            $this->seedBusinessData($businessPlan, $users);
            $this->seedAssets();
            $this->seedShu($users, $members);
            $this->seedAuditLogs($users, $roles);
            $this->seedSystemSettings($users);
        });

        // Seeder memasukkan id manual, sehingga sequence PostgreSQL tidak ikut naik.
        // Sinkronkan semua sequence SETELAH semua data masuk.
        $this->syncSequences();

        $this->command?->info('Koperasi demo data seeded successfully.');
        $this->command?->line('Demo login accounts use the password: Password123!');
    }

    /**
     * Menyamakan semua sequence auto increment PostgreSQL dengan MAX(id) tiap tabel.
     * Otomatis mencari semua kolom yang memakai nextval(), jadi tabel baru ikut tertangani.
     */
    private function syncSequences(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $columns = DB::select("
            SELECT table_name, column_name
            FROM information_schema.columns
            WHERE table_schema = current_schema()
              AND column_default LIKE 'nextval%'
        ");

        foreach ($columns as $c) {
            $table = $c->table_name;
            $column = $c->column_name;

            DB::statement("
                SELECT setval(
                    pg_get_serial_sequence('\"{$table}\"', '{$column}'),
                    COALESCE((SELECT MAX(\"{$column}\") FROM \"{$table}\"), 1),
                    EXISTS (SELECT 1 FROM \"{$table}\")
                )
            ");
        }
    }

    private function put(string $table, array $keys, array $row): void
    {
        $lookup = [];

        foreach ($keys as $key) {
            $lookup[$key] = $row[$key];
        }

        $values = array_diff_key($row, $lookup);

        DB::table($table)->updateOrInsert($lookup, $values);
    }

    private function putById(string $table, string $primaryKey, array $row): void
    {
        $this->put($table, [$primaryKey], $row);
    }

    /**
     * Seeder user:
     * - 1 Administrator
     * - 4 Pengurus
     * - 15 Anggota/calon anggota dari data awal
     * - 7 Anggota tambahan
     * - 7 Calon anggota tambahan
     */
    private function seedUsers(): array
    {
        $people = [
            'admin' => [
                'name' => 'Administrator Demo',
                'email' => 'admin@koperasi.test',
                'id_peran' => 1,
            ],
            'ketua' => [
                'name' => 'Budi Santoso',
                'email' => 'ketua@koperasi.test',
                'id_peran' => 4,
            ],
            'bendahara' => [
                'name' => 'Siti Rahmawati',
                'email' => 'bendahara@koperasi.test',
                'id_peran' => 5,
            ],
            'sekretaris' => [
                'name' => 'Dewi Anggraini',
                'email' => 'sekretaris@koperasi.test',
                'id_peran' => 6,
            ],
            'pengawas' => [
                'name' => 'Hendra Saputra',
                'email' => 'pengawas@koperasi.test',
                'id_peran' => 7,
            ],
        ];

        // Data user anggota yang sudah ada.
        $memberNames = [
            'Andi Pratama',
            'Rina Marlina',
            'Dedi Kurniawan',
            'Siti Nurhaliza',
            'Agus Setiawan',
            'Maya Puspita',
            'Fajar Hidayat',
            'Lina Permata',
            'Rizki Ramadhan',
            'Nanda Putri',
            'Yusuf Maulana',
            'Fitri Handayani',
            'Eko Saputra',
            'Putri Amelia',
            'Rudi Hartono',

            // 7 data tambahan untuk role anggota.
            'Arif Setiawan',
            'Dian Permatasari',
            'Wahyu Nugroho',
            'Intan Maharani',
            'Reza Firmansyah',
            'Nur Aisyah',
            'Bayu Prakoso',
        ];

        foreach ($memberNames as $index => $name) {
            $number = $index + 1;
            $key = sprintf('anggota%02d', $number);

            // Anggota 13 dan 14 tetap menjadi calon anggota seperti data awal.
            $roleId = ($number === 13 || $number === 14) ? 2 : 3;

            $people[$key] = [
                'name' => $name,
                'email' => sprintf('anggota%02d@koperasi.test', $number),
                'id_peran' => $roleId,
            ];
        }

        // 7 data tambahan untuk role calon_anggota.
        $prospectiveMemberNames = [
            'Rizal Maulana',
            'Citra Lestari',
            'Ilham Maulana',
            'Desi Anggraini',
            'Rian Kurniawan',
            'Vina Oktaviani',
            'Taufik Hidayat',
        ];

        foreach ($prospectiveMemberNames as $index => $name) {
            $number = $index + 1;
            $key = sprintf('calon%02d', $number);

            $people[$key] = [
                'name' => $name,
                'email' => sprintf('calon%02d@koperasi.test', $number),
                'id_peran' => 2,
            ];
        }

        $ids = [];

        foreach ($people as $key => $person) {
            $this->put('users', ['email'], [
                'id_peran' => $person['id_peran'],
                'email' => $person['email'],
                'name' => $person['name'],
                'email_verified_at' => self::CREATED_AT,
                'password' => Hash::make('Password123!'),
                'remember_token' => null,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);

            $ids[$key] = (int) DB::table('users')
                ->where('email', $person['email'])
                ->value('id');
        }

        return $ids;
    }

    private function seedRoles(): array
    {
        $roles = [
            1 => [
                'nama' => 'admin',
                'deskripsi' => 'Administrator sistem dan seluruh modul.',
            ],
            2 => [
                'nama' => 'calon_anggota',
                'deskripsi' => 'Pengguna yang masih dalam proses keanggotaan.',
            ],
            3 => [
                'nama' => 'anggota',
                'deskripsi' => 'Anggota koperasi aktif.',
            ],
            4 => [
                'nama' => 'ketua',
                'deskripsi' => 'Ketua koperasi dan pemberi persetujuan.',
            ],
            5 => [
                'nama' => 'bendahara',
                'deskripsi' => 'Pengelola transaksi dan kas koperasi.',
            ],
            6 => [
                'nama' => 'sekretaris',
                'deskripsi' => 'Pengelola administrasi dan keanggotaan.',
            ],
            7 => [
                'nama' => 'pengawas',
                'deskripsi' => 'Pengawas koperasi dan pelaporan.',
            ],
        ];

        foreach ($roles as $id => $role) {
            $this->putById('peran', 'id_peran', [
                'id_peran' => $id,
                'nama' => $role['nama'],
                'deskripsi' => $role['deskripsi'],
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        return $roles;
    }

    private function seedPermissionsAndRoleAssignments(array $roles): void
    {
        $moduleActions = [
            'anggota' => ['view', 'create', 'update', 'delete', 'verify'],
            'simpanan' => ['view', 'create', 'update', 'delete', 'verify'],
            'pinjaman' => ['view', 'create', 'update', 'delete', 'approve', 'disburse'],
            'keuangan' => ['view', 'create', 'update', 'delete', 'verify', 'report'],
            'unitusaha' => ['view', 'create', 'update', 'delete', 'report'],
            'aset' => ['view', 'create', 'update', 'delete', 'depreciate'],
            'shu' => ['view', 'create', 'update', 'calculate', 'approve', 'payout', 'report'],
            'sistem' => ['view', 'create', 'update', 'delete'],
            'audit' => ['view', 'export'],
        ];

        $permissionId = 1;
        $permissionIds = [];

        foreach ($moduleActions as $module => $actions) {
            foreach ($actions as $action) {
                $code = $module . '.' . $action;
                $permissionIds[$code] = $permissionId;

                $this->putById('hak_akses', 'id_hak_akses', [
                    'id_hak_akses' => $permissionId,
                    'kode' => $code,
                    'nama' => ucfirst($action) . ' ' . ucfirst($module),
                    'modul' => $module,
                    'aksi' => $action,
                    'created_at' => self::CREATED_AT,
                    'updated_at' => self::UPDATED_AT,
                ]);

                $permissionId++;
            }
        }

        $all = array_values($permissionIds);

        $idsFor = static function (array $codes) use ($permissionIds): array {
            $ids = [];

            foreach ($codes as $code) {
                if (isset($permissionIds[$code])) {
                    $ids[] = $permissionIds[$code];
                }
            }

            return $ids;
        };

        $viewAll = [];

        foreach (array_keys($moduleActions) as $module) {
            $viewAll[] = $module . '.view';
        }

        $rolePermissions = [
            1 => $all,

            2 => $idsFor([
                'anggota.view',
                'simpanan.view',
                'simpanan.create',
                'pinjaman.view',
                'pinjaman.create',
            ]),

            3 => $idsFor([
                'anggota.view',
                'simpanan.view',
                'simpanan.create',
                'pinjaman.view',
                'pinjaman.create',
                'unitusaha.view',
            ]),

            4 => $idsFor(array_merge($viewAll, [
                'anggota.verify',
                'pinjaman.approve',
                'shu.approve',
                'shu.report',
                'keuangan.report',
                'audit.view',
            ])),

            5 => $idsFor([
                'anggota.view',
                'simpanan.view',
                'simpanan.create',
                'simpanan.verify',
                'pinjaman.view',
                'pinjaman.create',
                'pinjaman.disburse',
                'keuangan.view',
                'keuangan.create',
                'keuangan.update',
                'keuangan.verify',
                'keuangan.report',
                'unitusaha.view',
                'unitusaha.create',
                'unitusaha.update',
                'unitusaha.report',
                'shu.view',
                'shu.calculate',
                'shu.payout',
                'shu.report',
                'aset.view',
            ]),

            6 => $idsFor([
                'anggota.view',
                'anggota.create',
                'anggota.update',
                'anggota.delete',
                'anggota.verify',
                'simpanan.view',
                'pinjaman.view',
                'pinjaman.create',
                'sistem.view',
                'audit.view',
            ]),

            7 => $idsFor(array_merge($viewAll, [
                'keuangan.report',
                'unitusaha.report',
                'shu.report',
                'audit.export',
            ])),
        ];

        foreach ($rolePermissions as $roleId => $permissionList) {
            foreach (array_unique($permissionList) as $idHakAkses) {
                DB::table('peran_hak_akses')->insertOrIgnore([
                    'id_peran' => $roleId,
                    'id_hak_akses' => $idHakAkses,
                ]);
            }
        }
    }

    /**
     * Seeder data anggota.
     *
     * ID 1-19  : Data anggota dan pengurus yang sudah ada.
     * ID 20-26 : 7 anggota tambahan.
     * ID 27-33 : 7 calon anggota tambahan.
     */
    private function seedMembers(array $users): array
    {
        $members = [
            1 => [
                'key' => 'anggota01',
                'name' => 'Andi Pratama',
                'birth' => '1990-04-12',
                'city' => 'Indramayu',
                'job' => 'Petani',
                'company' => 'Usaha Tani Pratama',
            ],
            2 => [
                'key' => 'anggota02',
                'name' => 'Rina Marlina',
                'birth' => '1992-08-23',
                'city' => 'Jatibarang',
                'job' => 'Pedagang',
                'company' => 'Warung Rina',
            ],
            3 => [
                'key' => 'anggota03',
                'name' => 'Dedi Kurniawan',
                'birth' => '1987-02-15',
                'city' => 'Lohbener',
                'job' => 'Petani',
                'company' => 'Tani Makmur',
            ],
            4 => [
                'key' => 'anggota04',
                'name' => 'Siti Nurhaliza',
                'birth' => '1994-11-02',
                'city' => 'Sindang',
                'job' => 'Guru',
                'company' => 'SD Negeri Sindang',
            ],
            5 => [
                'key' => 'anggota05',
                'name' => 'Agus Setiawan',
                'birth' => '1985-06-20',
                'city' => 'Kandanghaur',
                'job' => 'Peternak',
                'company' => 'Agus Farm',
            ],
            6 => [
                'key' => 'anggota06',
                'name' => 'Maya Puspita',
                'birth' => '1995-01-18',
                'city' => 'Balongan',
                'job' => 'Karyawan',
                'company' => 'PT Pesisir',
            ],
            7 => [
                'key' => 'anggota07',
                'name' => 'Fajar Hidayat',
                'birth' => '1989-09-08',
                'city' => 'Anjatan',
                'job' => 'Nelayan',
                'company' => 'Mandiri Bahari',
            ],
            8 => [
                'key' => 'anggota08',
                'name' => 'Lina Permata',
                'birth' => '1991-03-26',
                'city' => 'Krangkeng',
                'job' => 'Pedagang',
                'company' => 'Toko Permata',
            ],
            9 => [
                'key' => 'anggota09',
                'name' => 'Rizki Ramadhan',
                'birth' => '1996-07-14',
                'city' => 'Karangampel',
                'job' => 'Teknisi',
                'company' => 'Bengkel Rizki',
            ],
            10 => [
                'key' => 'anggota10',
                'name' => 'Nanda Putri',
                'birth' => '1993-12-05',
                'city' => 'Lelea',
                'job' => 'Wiraswasta',
                'company' => 'Nanda Collection',
            ],
            11 => [
                'key' => 'anggota11',
                'name' => 'Yusuf Maulana',
                'birth' => '1988-10-11',
                'city' => 'Kroya',
                'job' => 'Petani',
                'company' => 'Berkah Tani',
            ],
            12 => [
                'key' => 'anggota12',
                'name' => 'Fitri Handayani',
                'birth' => '1997-05-30',
                'city' => 'Pasekan',
                'job' => 'Karyawan',
                'company' => 'CV Mina Sejahtera',
            ],
            13 => [
                'key' => 'anggota13',
                'name' => 'Eko Saputra',
                'birth' => '1990-12-21',
                'city' => 'Losarang',
                'job' => 'Petani',
                'company' => 'Eko Tani',
            ],
            14 => [
                'key' => 'anggota14',
                'name' => 'Putri Amelia',
                'birth' => '1998-01-09',
                'city' => 'Gantar',
                'job' => 'Mahasiswa',
                'company' => null,
            ],
            15 => [
                'key' => 'anggota15',
                'name' => 'Rudi Hartono',
                'birth' => '1982-02-17',
                'city' => 'Cantigi',
                'job' => 'Pedagang',
                'company' => 'Rudi Jaya',
            ],

            // Menambahkan pengurus sebagai anggota koperasi.
            16 => [
                'key' => 'ketua',
                'name' => 'Budi Santoso',
                'birth' => '1980-05-12',
                'city' => 'Indramayu',
                'job' => 'Pegawai Swasta',
                'company' => 'PT Makmur Jaya',
            ],
            17 => [
                'key' => 'bendahara',
                'name' => 'Siti Rahmawati',
                'birth' => '1985-08-20',
                'city' => 'Lohbener',
                'job' => 'Wiraswasta',
                'company' => 'Toko Rahma',
            ],
            18 => [
                'key' => 'sekretaris',
                'name' => 'Dewi Anggraini',
                'birth' => '1990-11-15',
                'city' => 'Jatibarang',
                'job' => 'Guru',
                'company' => 'SMA Negeri 1',
            ],
            19 => [
                'key' => 'pengawas',
                'name' => 'Hendra Saputra',
                'birth' => '1978-03-22',
                'city' => 'Karangampel',
                'job' => 'Pensiunan',
                'company' => null,
            ],

            // 7 data tambahan role anggota.
            20 => [
                'key' => 'anggota16',
                'name' => 'Arif Setiawan',
                'birth' => '1991-03-15',
                'city' => 'Sindang',
                'job' => 'Wiraswasta',
                'company' => 'Arif Mandiri',
            ],
            21 => [
                'key' => 'anggota17',
                'name' => 'Dian Permatasari',
                'birth' => '1994-06-22',
                'city' => 'Jatibarang',
                'job' => 'Guru',
                'company' => 'SD Negeri Jatibarang',
            ],
            22 => [
                'key' => 'anggota18',
                'name' => 'Wahyu Nugroho',
                'birth' => '1988-09-17',
                'city' => 'Lohbener',
                'job' => 'Petani',
                'company' => 'Wahyu Tani',
            ],
            23 => [
                'key' => 'anggota19',
                'name' => 'Intan Maharani',
                'birth' => '1996-02-11',
                'city' => 'Balongan',
                'job' => 'Karyawan',
                'company' => 'PT Indramayu Sejahtera',
            ],
            24 => [
                'key' => 'anggota20',
                'name' => 'Reza Firmansyah',
                'birth' => '1992-12-03',
                'city' => 'Anjatan',
                'job' => 'Teknisi',
                'company' => 'Reza Teknik',
            ],
            25 => [
                'key' => 'anggota21',
                'name' => 'Nur Aisyah',
                'birth' => '1995-04-19',
                'city' => 'Krangkeng',
                'job' => 'Pedagang',
                'company' => 'Toko Aisyah',
            ],
            26 => [
                'key' => 'anggota22',
                'name' => 'Bayu Prakoso',
                'birth' => '1989-07-25',
                'city' => 'Karangampel',
                'job' => 'Peternak',
                'company' => 'Bayu Farm',
            ],

            // 7 data tambahan role calon_anggota.
            27 => [
                'key' => 'calon01',
                'name' => 'Rizal Maulana',
                'email' => 'calon01@koperasi.test',
                'birth' => '1993-05-12',
                'city' => 'Indramayu',
                'job' => 'Karyawan',
                'company' => 'CV Rizal Jaya',
            ],
            28 => [
                'key' => 'calon02',
                'name' => 'Citra Lestari',
                'email' => 'calon02@koperasi.test',
                'birth' => '1997-08-21',
                'city' => 'Sindang',
                'job' => 'Mahasiswa',
                'company' => null,
            ],
            29 => [
                'key' => 'calon03',
                'name' => 'Ilham Maulana',
                'email' => 'calon03@koperasi.test',
                'birth' => '1990-01-17',
                'city' => 'Jatibarang',
                'job' => 'Pedagang',
                'company' => 'Warung Ilham',
            ],
            30 => [
                'key' => 'calon04',
                'name' => 'Desi Anggraini',
                'email' => 'calon04@koperasi.test',
                'birth' => '1995-10-06',
                'city' => 'Lohbener',
                'job' => 'Guru',
                'company' => 'SD Negeri Lohbener',
            ],
            31 => [
                'key' => 'calon05',
                'name' => 'Rian Kurniawan',
                'email' => 'calon05@koperasi.test',
                'birth' => '1992-04-28',
                'city' => 'Kandanghaur',
                'job' => 'Nelayan',
                'company' => 'Usaha Nelayan Rian',
            ],
            32 => [
                'key' => 'calon06',
                'name' => 'Vina Oktaviani',
                'email' => 'calon06@koperasi.test',
                'birth' => '1998-07-13',
                'city' => 'Balongan',
                'job' => 'Karyawan',
                'company' => 'PT Pesisir',
            ],
            33 => [
                'key' => 'calon07',
                'name' => 'Taufik Hidayat',
                'email' => 'calon07@koperasi.test',
                'birth' => '1991-11-09',
                'city' => 'Anjatan',
                'job' => 'Petani',
                'company' => 'Taufik Tani',
            ],
        ];

        foreach ($members as $id => $member) {
            /*
             * Status keanggotaan:
             * 1-12  : aktif
             * 13-14 : menunggu_verifikasi
             * 15    : keluar
             * 16-26 : aktif (pengurus dan anggota tambahan)
             * 27-33 : menunggu_verifikasi (calon anggota tambahan)
             */
            if (
                $id <= 12 ||
                ($id >= 16 && $id <= 26)
            ) {
                $status = 'aktif';
            } elseif (
                ($id >= 13 && $id <= 14) ||
                ($id >= 27 && $id <= 33)
            ) {
                $status = 'menunggu_verifikasi';
            } else {
                $status = 'keluar';
            }

            $activeAt = in_array($status, ['aktif', 'keluar'], true)
                ? '2024-01-' . str_pad(
                    (string) (($id % 27) + 1),
                    2,
                    '0',
                    STR_PAD_LEFT
                ) . ' 09:00:00'
                : null;

            $email = $member['email'] ?? (
                in_array($member['key'], [
                    'ketua',
                    'bendahara',
                    'sekretaris',
                    'pengawas',
                ], true)
                    ? $member['key'] . '@koperasi.test'
                    : sprintf('anggota%02d@koperasi.test', $id)
            );

            $this->putById('anggota', 'id_anggota', [
                'id_anggota' => $id,
                'id_pengguna' => $users[$member['key']],
                'nomor_anggota' => sprintf('KOP-%04d', $id),
                'nama_lengkap' => $member['name'],
                'nik' => sprintf('321200%010d', $id),
                'foto_ktp' => null,
                'tempat_lahir' => $member['city'],
                'tanggal_lahir' => $member['birth'],
                'jenis_kelamin' => in_array(
                    $id,
                    [2, 4, 6, 8, 10, 12, 14, 17, 18, 21, 23, 25, 28, 30, 32],
                    true
                ) ? 'perempuan' : 'laki-laki',
                'alamat' => 'Desa ' . $member['city'] . ', Kabupaten Indramayu',
                'nomor_telepon' => sprintf('0812%08d', 10000000 + $id),
                'email' => $email,
                'pekerjaan' => $member['job'],
                'nama_perusahaan' => $member['company'],
                'jabatan' => $id === 1 ? 'Koordinator Kelompok Tani' : null,
                'alamat_pekerjaan' => $member['company']
                    ? 'Kabupaten Indramayu'
                    : null,
                'status_keanggotaan' => $status,
                'diaktifkan_pada' => $activeAt,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        return $members;
    }

    private function seedCashAccounts(): void
    {
        $rows = [
            [1, 'KAS-001', 'Kas Tunai Koperasi', 'kas', null, '25000000.00', '2026-01-01', true],
            [2, 'BANK-BRI', 'Bank BRI Operasional', 'bank', '1234-01-000888-53-1', '85000000.00', '2026-01-01', true],
            [3, 'BANK-MDR', 'Bank Mandiri Cadangan', 'bank', '123-00-9988776-5', '20000000.00', '2026-01-01', true],
        ];

        foreach ($rows as [$id, $kode, $nama, $jenis, $rekening, $saldo, $tanggalSaldo, $aktif]) {
            $this->putById('akun_kas_bank', 'id_akun_kas_bank', [
                'id_akun_kas_bank' => $id,
                'kode' => $kode,
                'nama' => $nama,
                'jenis' => $jenis,
                'nomor_rekening' => $rekening,
                'saldo_awal' => $saldo,
                'tanggal_saldo_awal' => $tanggalSaldo,
                'aktif' => $aktif,
            ]);
        }
    }

    private function seedFinancialCategories(): void
    {
        $rows = [
            [1, 'SIMPANAN_POKOK', 'Simpanan Pokok', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan pokok anggota.'],
            [2, 'SIMPANAN_WAJIB', 'Simpanan Wajib', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan wajib anggota.'],
            [3, 'SIMPANAN_SUKARELA', 'Simpanan Sukarela', 'masuk', 'NERACA', null, false, true, 'Penerimaan simpanan sukarela anggota.'],
            [4, 'PENCAIRAN_PINJAMAN', 'Pencairan Pinjaman', 'keluar', 'NERACA', null, true, true, 'Pencairan pokok pinjaman kepada anggota.'],
            [5, 'PEMBAYARAN_ANGSURAN', 'Pembayaran Angsuran', 'masuk', 'NERACA', null, true, true, 'Penerimaan pembayaran pinjaman; detail komponen menjadi dasar pemisahan pokok dan jasa.'],
            [6, 'JASA_PINJAMAN', 'Jasa Pinjaman', 'masuk', 'PENDAPATAN', 'jasa_pinjaman', false, true, 'Pendapatan jasa pinjaman.'],
            [7, 'ADMIN_PINJAMAN', 'Administrasi Pinjaman', 'masuk', 'PENDAPATAN', 'jasa_pinjaman', false, true, 'Penerimaan biaya administrasi pinjaman.'],
            [8, 'PENJUALAN_BARANG', 'Penjualan Barang', 'masuk', 'PENDAPATAN', null, false, true, 'Penerimaan penjualan unit usaha.'],
            [9, 'PEMBELIAN_BARANG', 'Pembelian Persediaan', 'keluar', 'NERACA', null, false, true, 'Pembelian barang dagang menambah persediaan.'],
            [10, 'BIAYA_ATK', 'Biaya ATK', 'keluar', 'BEBAN', 'biaya_atk', true, true, 'Pengeluaran alat tulis kantor.'],
            [11, 'BIAYA_TRANSPORT', 'Biaya Transportasi', 'keluar', 'BEBAN', 'biaya_transport', true, true, 'Pengeluaran transportasi operasional.'],
            [12, 'BUNGA_BANK', 'Pendapatan Bunga Bank', 'masuk', 'PENDAPATAN', 'bunga_bank', false, true, 'Bunga rekening bank koperasi.'],
            [13, 'PEMBAYARAN_SHU', 'Pembayaran SHU', 'keluar', 'NERACA', null, true, true, 'Pembayaran alokasi SHU kepada penerima.'],
            [14, 'ADMIN_BANK', 'Administrasi Bank', 'keluar', 'BEBAN', 'admin_bank', true, true, 'Biaya administrasi rekening bank.'],
            [15, 'PAJAK', 'Pajak', 'keluar', 'BEBAN', 'pajak', true, true, 'Pembayaran pajak koperasi.'],
            [16, 'SEWA_TEMPAT', 'Sewa Tempat', 'keluar', 'BEBAN', 'sewa', true, true, 'Biaya sewa kantor atau gudang.'],
            [17, 'MUTASI_KAS_BANK', 'Mutasi Kas ke Bank', 'mutasi', 'NERACA', null, false, true, 'Pemindahan dana antar akun kas dan bank.'],
            [18, 'PENARIKAN_SIMPANAN', 'Penarikan Simpanan Anggota', 'keluar', 'NERACA', null, false, true, 'Pengeluaran kas atau bank untuk penarikan simpanan anggota.'],
        ];

        foreach ($rows as [$id, $kode, $nama, $arah, $kelompok, $pos, $verifikasi, $aktif, $deskripsi]) {
            $this->putById('kategori_transaksi_keuangan', 'id_kategori_transaksi', [
                'id_kategori_transaksi' => $id,
                'kode' => $kode,
                'nama' => $nama,
                'arah_transaksi' => $arah,
                'kelompok_laporan' => $kelompok,
                'pos_laporan' => $pos,
                'perlu_verifikasi' => $verifikasi,
                'status_aktif' => $aktif,
                'deskripsi' => $deskripsi,
            ]);
        }
    }

    private function seedSavingsTypes(): void
    {
        $rows = [
            [1, 'POKOK', 'Simpanan Pokok', 'Setoran pokok satu kali saat menjadi anggota.', '1000000.00', true, true],
            [2, 'WAJIB', 'Simpanan Wajib', 'Setoran wajib bulanan anggota.', '5000.00', true, true],
            [3, 'SUKARELA', 'Simpanan Sukarela', 'Setoran tambahan sesuai kemampuan anggota.', null, false, true],
        ];

        foreach ($rows as [$id, $kode, $nama, $deskripsi, $nominal, $wajib, $aktif]) {
            $this->putById('jenis_simpanan', 'id_jenis_simpanan', [
                'id_jenis_simpanan' => $id,
                'kode' => $kode,
                'nama' => $nama,
                'deskripsi' => $deskripsi,
                'nominal_standar' => $nominal,
                'wajib_dibayar' => $wajib,
                'status_aktif' => $aktif,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }
    }

    private function seedSavingsAccounts(): void
    {
        $activeMembers = array_merge(range(1, 12), range(16, 19));
        $index = 0;

        foreach ($activeMembers as $memberId) {
            for ($typeId = 1; $typeId <= 3; $typeId++) {
                $id = ($index * 3) + $typeId;

                $this->putById('simpanan', 'id_simpanan', [
                    'id_simpanan' => $id,
                    'id_anggota' => $memberId,
                    'id_jenis_simpanan' => $typeId,
                    'nomor_rekening_simpanan' => sprintf('SMP-%04d-%02d', $memberId, $typeId),
                    'target_simpanan' => $typeId === 3 ? '5000000.00' : null,
                    'tanggal_dibuka' => sprintf(
                        '2026-01-%02d',
                        (($memberId + $typeId) % 20) + 1
                    ),
                    'status' => 'aktif',
                    'created_at' => self::CREATED_AT,
                    'updated_at' => self::UPDATED_AT,
                ]);
            }

            $index++;
        }
    }

    private function buildSavingsTransactions(array $users): array
    {
        $rows = [];
        $id = 1;
        $activeMembers = array_merge(range(1, 12), range(16, 19));

        $statusByPeriod = [
            '2026-02' => [
                3 => 'menunggu',
                6 => 'ditolak',
                9 => 'menunggu',
            ],
            '2026-03' => [
                2 => 'ditolak',
                7 => 'menunggu',
                11 => 'ditolak',
            ],
        ];

        // SIMPANAN POKOK: seluruhnya diterima.
        $index = 0;

        foreach ($activeMembers as $memberId) {
            $rows[] = [
                'id_transaksi_simpanan' => $id,
                'id_simpanan' => ($index * 3) + 1,
                'id_anggota' => $memberId,
                'nominal' => '1000000.00',
                'tanggal_pembayaran' => sprintf(
                    '2026-01-%02d',
                    ($memberId % 28) + 1
                ),
                'metode_pembayaran' => $memberId % 2 === 0 ? 'transfer' : 'tunai',
                'periode' => null,
                'jenis_transaksi' => 'setor',
                'status' => 'diterima',
                'id_transaksi_keuangan' => $id,
                'dicatat_oleh' => $users['bendahara'],
                'catatan' => 'Setoran awal simpanan pokok anggota.',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
                '_finance_category' => 1,
            ];

            $id++;
            $index++;
        }

        // SIMPANAN WAJIB: pembayaran Februari dan Maret.
        foreach (['2026-02', '2026-03'] as $period) {
            $index = 0;

            foreach ($activeMembers as $memberId) {
                $status = $statusByPeriod[$period][$memberId] ?? 'diterima';
                $financeId = $status === 'diterima' ? $id : null;

                $notes = match ($status) {
                    'menunggu' => 'Setoran simpanan wajib menunggu verifikasi bendahara.',
                    'ditolak' => 'Setoran simpanan wajib ditolak karena bukti pembayaran tidak sesuai.',
                    default => 'Setoran simpanan wajib bulan ' . $period . '.',
                };

                $rows[] = [
                    'id_transaksi_simpanan' => $id,
                    'id_simpanan' => ($index * 3) + 2,
                    'id_anggota' => $memberId,
                    'nominal' => '100000.00',
                    'tanggal_pembayaran' => $period . '-' . str_pad(
                        (string) (($memberId % 20) + 1),
                        2,
                        '0',
                        STR_PAD_LEFT
                    ),
                    'metode_pembayaran' => $memberId % 3 === 0
                        ? 'QRIS'
                        : ($memberId % 2 === 0 ? 'transfer' : 'tunai'),
                    'periode' => $period,
                    'jenis_transaksi' => 'setor',
                    'status' => $status,
                    'id_transaksi_keuangan' => $financeId,
                    'dicatat_oleh' => $users['bendahara'],
                    'catatan' => $notes,
                    'created_at' => self::CREATED_AT,
                    'updated_at' => self::UPDATED_AT,
                    '_finance_category' => 2,
                ];

                $id++;
                $index++;
            }
        }

        // SIMPANAN SUKARELA: variasi setoran awal.
        $voluntary = [
            [
                'member' => 1,
                'amount' => '250000.00',
                'status' => 'diterima',
                'date' => '2026-04-06',
                'method' => 'transfer',
            ],
            [
                'member' => 2,
                'amount' => '500000.00',
                'status' => 'menunggu',
                'date' => '2026-04-07',
                'method' => 'QRIS',
            ],
            [
                'member' => 4,
                'amount' => '150000.00',
                'status' => 'ditolak',
                'date' => '2026-04-09',
                'method' => 'transfer',
            ],
            [
                'member' => 5,
                'amount' => '300000.00',
                'status' => 'diterima',
                'date' => '2026-04-10',
                'method' => 'tunai',
            ],
            [
                'member' => 7,
                'amount' => '400000.00',
                'status' => 'menunggu',
                'date' => '2026-04-12',
                'method' => 'transfer',
            ],
            [
                'member' => 8,
                'amount' => '200000.00',
                'status' => 'diterima',
                'date' => '2026-04-13',
                'method' => 'QRIS',
            ],
            [
                'member' => 10,
                'amount' => '750000.00',
                'status' => 'ditolak',
                'date' => '2026-04-15',
                'method' => 'transfer',
            ],
            [
                'member' => 12,
                'amount' => '350000.00',
                'status' => 'diterima',
                'date' => '2026-04-17',
                'method' => 'tunai',
            ],
        ];

        foreach ($voluntary as $transaction) {
            $memberId = $transaction['member'];
            $status = $transaction['status'];
            $index = array_search($memberId, $activeMembers, true);

            $financeId = $status === 'diterima' ? $id : null;

            $rows[] = [
                'id_transaksi_simpanan' => $id,
                'id_simpanan' => ($index * 3) + 3,
                'id_anggota' => $memberId,
                'nominal' => $transaction['amount'],
                'tanggal_pembayaran' => $transaction['date'],
                'metode_pembayaran' => $transaction['method'],
                'periode' => '2026-04',
                'jenis_transaksi' => 'setor',
                'status' => $status,
                'id_transaksi_keuangan' => $financeId,
                'dicatat_oleh' => $users['bendahara'],
                'catatan' => match ($status) {
                    'menunggu' => 'Setoran sukarela menunggu verifikasi bendahara.',
                    'ditolak' => 'Setoran sukarela ditolak karena bukti pembayaran tidak valid.',
                    default => 'Setoran tambahan simpanan sukarela.',
                },
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
                '_finance_category' => 3,
            ];

            $id++;
        }

        // SETORAN TAMBAHAN SUKARELA.
        // Setoran ini menjadi saldo yang tersedia untuk skenario penarikan.
        // ID transaksi keuangan dimulai dari 103 karena data keuangan demo
        // yang sudah ada menggunakan ID sampai 102.
        $additionalDeposits = [
            [
                'member' => 3,
                'amount' => '175000.00',
                'date' => '2026-04-18',
                'method' => 'transfer',
            ],
            [
                'member' => 6,
                'amount' => '225000.00',
                'date' => '2026-04-19',
                'method' => 'tunai',
            ],
            [
                'member' => 9,
                'amount' => '125000.00',
                'date' => '2026-04-20',
                'method' => 'QRIS',
            ],
            [
                'member' => 11,
                'amount' => '400000.00',
                'date' => '2026-04-21',
                'method' => 'transfer',
            ],
        ];

        $financeId = 103;

        foreach ($additionalDeposits as $transaction) {
            $memberId = $transaction['member'];
            $index = array_search($memberId, $activeMembers, true);

            $rows[] = [
                'id_transaksi_simpanan' => $id,
                'id_simpanan' => ($index * 3) + 3,
                'id_anggota' => $memberId,
                'nominal' => $transaction['amount'],
                'tanggal_pembayaran' => $transaction['date'],
                'metode_pembayaran' => $transaction['method'],
                'periode' => '2026-04',
                'jenis_transaksi' => 'setor',
                'status' => 'diterima',
                'id_transaksi_keuangan' => $financeId,
                'dicatat_oleh' => $users['bendahara'],
                'catatan' => 'Setoran tambahan simpanan sukarela.',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
                '_finance_category' => 3,
            ];

            $id++;
            $financeId++;
        }

        // PENARIKAN SUKARELA.
        // Setiap penarikan diterima tidak melebihi saldo hasil setoran sebelumnya.
        $withdrawals = [
            [
                'member' => 1,
                'amount' => '50000.00',
                'date' => '2026-04-20',
                'method' => 'transfer',
                'status' => 'diterima',
                'finance_id' => 107,
                'note' => 'Penarikan sebagian saldo sukarela untuk kebutuhan pribadi.',
            ],
            [
                'member' => 5,
                'amount' => '100000.00',
                'date' => '2026-04-18',
                'method' => 'tunai',
                'status' => 'diterima',
                'finance_id' => 108,
                'note' => 'Penarikan sebagian simpanan sukarela.',
            ],
            [
                'member' => 8,
                'amount' => '50000.00',
                'date' => '2026-04-22',
                'method' => 'transfer',
                'status' => 'diterima',
                'finance_id' => 109,
                'note' => 'Penarikan sebagian saldo sukarela.',
            ],
            [
                'member' => 12,
                'amount' => '150000.00',
                'date' => '2026-04-26',
                'method' => 'tunai',
                'status' => 'diterima',
                'finance_id' => 110,
                'note' => 'Penarikan untuk kebutuhan anggota.',
            ],
            [
                'member' => 1,
                'amount' => '25000.00',
                'date' => '2026-04-27',
                'method' => 'transfer',
                'status' => 'diterima',
                'finance_id' => 111,
                'note' => 'Penarikan kedua dari saldo sukarela.',
            ],
            [
                'member' => 5,
                'amount' => '150000.00',
                'date' => '2026-04-27',
                'method' => 'tunai',
                'status' => 'diterima',
                'finance_id' => 112,
                'note' => 'Penarikan lanjutan dari saldo sukarela.',
            ],
            [
                'member' => 3,
                'amount' => '25000.00',
                'date' => '2026-04-22',
                'method' => 'transfer',
                'status' => 'menunggu',
                'finance_id' => null,
                'note' => 'Permintaan penarikan menunggu verifikasi bendahara.',
            ],
            [
                'member' => 6,
                'amount' => '50000.00',
                'date' => '2026-04-24',
                'method' => 'transfer',
                'status' => 'ditolak',
                'finance_id' => null,
                'note' => 'Penarikan ditolak setelah pemeriksaan pengajuan.',
            ],
        ];

        foreach ($withdrawals as $transaction) {
            $memberId = $transaction['member'];
            $index = array_search($memberId, $activeMembers, true);

            $rows[] = [
                'id_transaksi_simpanan' => $id,
                'id_simpanan' => ($index * 3) + 3,
                'id_anggota' => $memberId,
                'nominal' => $transaction['amount'],
                'tanggal_pembayaran' => $transaction['date'],
                'metode_pembayaran' => $transaction['method'],
                'periode' => '2026-04',
                'jenis_transaksi' => 'tarik',
                'status' => $transaction['status'],
                'id_transaksi_keuangan' => $transaction['finance_id'],
                'dicatat_oleh' => $users['bendahara'],
                'catatan' => $transaction['note'],
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
                '_finance_category' => 18,
            ];

            $id++;
        }

        return $rows;
    }

    private function seedFinancialTransactions(
        array $users,
        array $savingsTransactions,
        array $loanPlan,
        array $businessPlan
    ): void {
        // TRANSAKSI SIMPANAN
        foreach ($savingsTransactions as $row) {
            if (
                $row['status'] !== 'diterima' ||
                $row['id_transaksi_keuangan'] === null
            ) {
                continue;
            }

            $financeId = (int) $row['id_transaksi_keuangan'];

            $this->writeFinancialTransaction(
                $financeId,
                (int) $row['_finance_category'],
                $row['nominal'],
                $row['tanggal_pembayaran'],
                null,
                $financeId % 3 === 0 ? 2 : 1,
                'transaksi_simpanan',
                (int) $row['id_transaksi_simpanan'],
                $row['catatan'],
                $users['bendahara'],
                $row['metode_pembayaran']
            );
        }

        // PENCAIRAN PINJAMAN
        foreach ($loanPlan['disbursements'] as $row) {
            $this->writeFinancialTransaction(
                (int) $row['id_transaksi_keuangan'],
                4,
                $row['nominal'],
                $row['tanggal_pencairan'],
                2,
                null,
                'pencairan_pinjaman',
                (int) $row['id_pencairan'],
                'Pencairan pinjaman ' . $row['id_pinjaman'],
                $users['bendahara'],
                $row['metode_pembayaran']
            );
        }

        // PEMBAYARAN ANGSURAN PINJAMAN
        foreach ($loanPlan['payments'] as $payment) {
            if ($payment['id_transaksi_keuangan'] === null) {
                continue;
            }

            $this->writeFinancialTransaction(
                (int) $payment['id_transaksi_keuangan'],
                5,
                $payment['nominal'],
                $payment['tanggal_pembayaran'],
                null,
                1,
                'pembayaran_pinjaman',
                (int) $payment['id_pembayaran_pinjaman'],
                'Penerimaan pembayaran pinjaman ' . $payment['nomor_kwitansi'],
                $users['bendahara'],
                $payment['metode_pembayaran']
            );
        }

        // PEMBELIAN BARANG
        foreach ($businessPlan['purchaseOrders'] as $purchaseId => $row) {
            $this->writeFinancialTransaction(
                (int) $row['id_transaksi_keuangan'],
                9,
                $row['total_pembelian'],
                $row['tanggal_pembelian'],
                1,
                null,
                'pembelian_barang',
                (int) $purchaseId,
                'Pembelian persediaan ' . $row['nomor_pembelian'],
                $users['bendahara'],
                'transfer'
            );
        }

        // PENJUALAN BARANG
        foreach ($businessPlan['sales'] as $saleId => $row) {
            $this->writeFinancialTransaction(
                (int) $row['id_transaksi_keuangan'],
                8,
                $row['total_penjualan'],
                $row['tanggal_penjualan'],
                null,
                $saleId % 3 === 0 ? 2 : 1,
                'penjualan_barang',
                (int) $saleId,
                'Penerimaan penjualan ' . $row['nomor_penjualan'],
                $users['bendahara'],
                $saleId % 2 === 0 ? 'QRIS' : 'tunai'
            );
        }

        // PEMBAYARAN SHU
        $shuPayments = [
            [91, 1500000.00, '2026-08-10', 1],
            [92, 1250000.00, '2026-08-12', 2],
            [93, 2000000.00, '2026-08-15', 3],
            [94, 1750000.00, '2026-08-18', 4],
            [95, 800000.00, '2026-08-20', 5],
        ];

        foreach ($shuPayments as [$financeId, $amount, $date, $payoutId]) {
            $this->writeFinancialTransaction(
                $financeId,
                13,
                number_format($amount, 2, '.', ''),
                $date,
                2,
                null,
                'pembayaran_shu',
                $payoutId,
                'Pembayaran sebagian SHU penerima ' . $payoutId,
                $users['bendahara'],
                $payoutId % 2 === 0 ? 'transfer' : 'tunai'
            );
        }

        // TRANSAKSI OPERASIONAL
        $operationalTransactions = [
            [96, 10, '950000.00', '2026-06-03', 1, null, 'Pembelian alat tulis kantor.'],
            [97, 11, '600000.00', '2026-06-17', 1, null, 'Transportasi kunjungan anggota.'],
            [98, 12, '175000.00', '2026-07-01', null, 2, 'Pendapatan bunga rekening bank.'],
            [99, 14, '75000.00', '2026-07-02', 2, null, 'Administrasi rekening bulanan.'],
            [100, 16, '2500000.00', '2026-07-05', 1, null, 'Pembayaran sewa kantor koperasi.'],
            [101, 15, '1300000.00', '2026-07-10', 2, null, 'Pembayaran pajak masa.'],
            [102, 17, '5000000.00', '2026-07-15', 1, 2, 'Mutasi dana kas ke rekening BRI.'],
        ];

        foreach (
            $operationalTransactions as [
                $id,
                $category,
                $amount,
                $date,
                $from,
                $to,
                $description
            ]
        ) {
            $this->writeFinancialTransaction(
                $id,
                $category,
                $amount,
                $date,
                $from,
                $to,
                null,
                null,
                $description,
                $users['bendahara']
            );
        }
    }

    private function buildLoanPlan(array $users): array
    {
        $types = [
            1 => [
                'nama' => 'Pinjaman Reguler',
                'minimal' => '500000.00',
                'maksimal' => '3000000.00',
                'admin' => '30000.00',
                'periode' => 3,
                'status' => 'aktif',
            ],
            2 => [
                'nama' => 'Pinjaman Penutup SP',
                'minimal' => '1000000.00',
                'maksimal' => '1000000.00',
                'admin' => '30000.00',
                'periode' => 3,
                'status' => 'aktif',
            ],
            // 2 => ['nama' => 'Pinjaman Konsumtif', 'minimal' => '500000.00', 'maksimal' => '3000000.00', 'admin' => '20000.00', 'periode' => 3, 'status' => 'aktif'],
            // 3 => ['nama' => 'Pinjaman Darurat', 'minimal' => '200000.00', 'maksimal' => '3000000.00', 'admin' => '10000.00', 'periode' => 1, 'status' => 'aktif'],
            // 4 => ['nama' => 'Pinjaman Simpanan Pokok Awal', 'minimal' => '1000000.00', 'maksimal' => '3000000.00', 'admin' => '10000.00', 'periode' => 1, 'status' => 'aktif'],
        ];

        $loans = [
            1 => [
                'member' => 1,
                'type' => 1,
                'nomor' => 'PJM-2026-0001',
                'skema' => 'angsuran',
                'apply' => '5000000.00',
                'approved' => '5000000.00',
                'tenor' => 10,
                'approved_tenor' => 10,
                'tujuan' => 'Modal pembelian pupuk dan benih.',
                'status' => 'aktif',
                'total' => '5280000.00',
                'remaining' => '4000000.00',
                'tanggal' => '2026-01-10',
                'diajukan' => '2026-01-10 09:00:00',
                'disetujui' => '2026-01-13 11:00:00',
                'dicairkan' => '2026-01-15 10:30:00',
                'dilunasi' => null,
                'editor' => $users['ketua'],
            ],
            2 => [
                'member' => 2,
                'type' => 1,
                'nomor' => 'PJM-2026-0002',
                'skema' => 'angsuran',
                'apply' => '3000000.00',
                'approved' => '3000000.00',
                'tenor' => 6,
                'approved_tenor' => 6,
                'tujuan' => 'Perbaikan kios dan penambahan stok dagangan.',
                'status' => 'aktif',
                'total' => '3140000.00',
                'remaining' => '2000000.00',
                'tanggal' => '2026-02-02',
                'diajukan' => '2026-02-02 09:00:00',
                'disetujui' => '2026-02-05 12:00:00',
                'dicairkan' => '2026-02-07 10:00:00',
                'dilunasi' => null,
                'editor' => $users['ketua'],
            ],
            3 => [
                'member' => 3,
                'type' => 1,
                'nomor' => 'PJM-2026-0003',
                'skema' => 'angsuran',
                'apply' => '10000000.00',
                'approved' => '8000000.00',
                'tenor' => 12,
                'approved_tenor' => 12,
                'tujuan' => 'Perbaikan saluran irigasi dan alat pertanian.',
                'status' => 'aktif',
                'total' => '8510000.04',
                'remaining' => '5999999.99',
                'tanggal' => '2026-03-01',
                'diajukan' => '2026-03-01 09:00:00',
                'disetujui' => '2026-03-04 14:00:00',
                'dicairkan' => '2026-03-06 10:00:00',
                'dilunasi' => null,
                'editor' => $users['ketua'],
            ],
            4 => [
                'member' => 4,
                'type' => 1,
                'nomor' => 'PJM-2026-0004',
                'skema' => 'angsuran',
                'apply' => '2500000.00',
                'approved' => '2500000.00',
                'tenor' => 5,
                'approved_tenor' => 5,
                'tujuan' => 'Kebutuhan darurat keluarga.',
                'status' => 'lunas',
                'total' => '2610000.00',
                'remaining' => '0.00',
                'tanggal' => '2026-04-01',
                'diajukan' => '2026-04-01 09:00:00',
                'disetujui' => '2026-04-03 14:00:00',
                'dicairkan' => '2026-04-04 10:00:00',
                'dilunasi' => '2026-09-10 15:00:00',
                'editor' => $users['ketua'],
            ],
            5 => [
                'member' => 5,
                'type' => 1,
                'nomor' => 'PJM-2026-0005',
                'skema' => 'fleksibel',
                'apply' => '4000000.00',
                'approved' => null,
                'tenor' => 8,
                'approved_tenor' => null,
                'tujuan' => 'Modal membeli bibit dan pakan ternak.',
                'status' => 'diajukan',
                'total' => '0.00',
                'remaining' => '0.00',
                'tanggal' => '2026-09-15',
                'diajukan' => '2026-09-15 09:00:00',
                'disetujui' => null,
                'dicairkan' => null,
                'dilunasi' => null,
                'editor' => null,
            ],
            6 => [
                'member' => 6,
                'type' => 1,
                'nomor' => 'PJM-2026-0006',
                'skema' => 'angsuran',
                'apply' => '2000000.00',
                'approved' => null,
                'tenor' => 6,
                'approved_tenor' => null,
                'tujuan' => 'Pembelian barang elektronik rumah tangga.',
                'status' => 'ditolak',
                'total' => '0.00',
                'remaining' => '0.00',
                'tanggal' => '2026-08-01',
                'diajukan' => '2026-08-01 09:00:00',
                'disetujui' => null,
                'dicairkan' => null,
                'dilunasi' => null,
                'editor' => $users['ketua'],
            ],
            7 => [
                'member' => 7,
                'type' => 1,
                'nomor' => 'PJM-2026-0007',
                'skema' => 'angsuran',
                'apply' => '6000000.00',
                'approved' => '5500000.00',
                'tenor' => 12,
                'approved_tenor' => 12,
                'tujuan' => 'Perluasan usaha perikanan.',
                'status' => 'disetujui',
                'total' => '5850000.00',
                'remaining' => '5500000.00',
                'tanggal' => '2026-09-01',
                'diajukan' => '2026-09-01 09:00:00',
                'disetujui' => '2026-09-05 15:00:00',
                'dicairkan' => null,
                'dilunasi' => null,
                'editor' => $users['ketua'],
            ],
            8 => [
                'member' => 8,
                'type' => 1,
                'nomor' => 'PJM-2026-0008',
                'skema' => 'fleksibel',
                'apply' => '1500000.00',
                'approved' => null,
                'tenor' => 4,
                'approved_tenor' => null,
                'tujuan' => 'Perbaikan tempat usaha.',
                'status' => 'diajukan',
                'total' => '0.00',
                'remaining' => '0.00',
                'tanggal' => '2026-09-20',
                'diajukan' => '2026-09-20 09:00:00',
                'disetujui' => null,
                'dicairkan' => null,
                'dilunasi' => null,
                'editor' => null,
            ],
        ];

        $approvalRows = [];

        foreach ($loans as $loanId => $loan) {
            foreach (['ketua', 'bendahara'] as $role) {
                if ($loanId <= 4 || $loanId === 7) {
                    $decision = 'disetujui';
                    $approver = $users[$role];
                    $approvedAt = new \DateTimeImmutable($loan['disetujui']);

                    $decidedAt = (
                        $role === 'bendahara'
                            ? $approvedAt
                            : $approvedAt->modify('-1 hour')
                    )->format('Y-m-d H:i:s');

                    $note = 'Disetujui sesuai hasil pemeriksaan dan kemampuan pembayaran.';
                } elseif ($loanId === 6) {
                    $decision = 'ditolak';
                    $approver = $users[$role];
                    $decidedAt = '2026-08-03 14:00:00';
                    $note = 'Pengajuan belum memenuhi hasil penilaian kelayakan.';
                } elseif ($loanId === 8 && $role === 'ketua') {
                    $decision = 'disetujui';
                    $approver = $users[$role];
                    $decidedAt = '2026-09-22 14:00:00';
                    $note = 'Dapat diproses ke pemeriksaan bendahara.';
                } else {
                    $decision = 'menunggu';
                    $approver = null;
                    $decidedAt = null;
                    $note = 'Menunggu keputusan penyetuju.';
                }

                // $approvalRows[] = [
                //     'id_persetujuan' => count($approvalRows) + 1,
                //     'id_pinjaman' => $loanId,
                //     'peran_penyetuju' => $role,
                //     'id_penyetuju' => $approver,
                //     'keputusan' => $decision,
                //     'catatan' => $note,
                //     'diputuskan_pada' => $decidedAt,
                //     'created_at' => self::CREATED_AT,
                //     'updated_at' => self::UPDATED_AT,
                // ];
            }
        }

        $disbursements = [];

        foreach (range(1, 4) as $loanId) {
            $amount = $loans[$loanId]['approved'];

            $disbursements[] = [
                'id_pencairan' => $loanId,
                'id_pinjaman' => $loanId,
                'nominal' => $amount,
                'tanggal_pencairan' => substr($loans[$loanId]['dicairkan'], 0, 10),
                'metode_pembayaran' => $loanId % 2 === 0 ? 'transfer' : 'tunai',
                'nomor_referensi' => sprintf('CAIR-2026-%04d', $loanId),
                'status' => 'berhasil',
                'id_transaksi_keuangan' => 56 + $loanId,
                'diproses_oleh' => $users['bendahara'],
                'catatan' => 'Pencairan setelah persetujuan ketua dan bendahara.',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ];
        }

        $periods = [];
        $installments = [];
        $paymentInstallments = [];
        $installmentId = 1;
        $paidCountByLoan = [
            1 => 2,
            2 => 2,
            3 => 3,
            4 => 5,
        ];

        $paymentId = 1;
        $paymentDetails = [];
        $payments = [];
        $paymentFinanceId = 61;

        $schedule = [
            1 => [
                'tenor' => 10,
                'principal' => 500000.00,
                'service' => 25000.00,
                'admin' => 30000.00,
                'start_due' => '2026-02-15',
                'period_start' => '2026-01-15',
                'period_end' => '2026-11-15',
                'start_balance' => 5000000.00,
            ],
            2 => [
                'tenor' => 6,
                'principal' => 500000.00,
                'service' => 20000.00,
                'admin' => 20000.00,
                'start_due' => '2026-03-15',
                'period_start' => '2026-02-07',
                'period_end' => '2026-08-07',
                'start_balance' => 3000000.00,
            ],
            3 => [
                'tenor' => 12,
                'principal' => 666666.67,
                'service' => 40000.00,
                'admin' => 30000.00,
                'start_due' => '2026-04-06',
                'period_start' => '2026-03-06',
                'period_end' => '2027-03-06',
                'start_balance' => 8000000.00,
            ],
            4 => [
                'tenor' => 5,
                'principal' => 500000.00,
                'service' => 20000.00,
                'admin' => 10000.00,
                'start_due' => '2026-05-04',
                'period_start' => '2026-04-04',
                'period_end' => '2026-09-04',
                'start_balance' => 2500000.00,
            ],
        ];

        foreach ($schedule as $loanId => $config) {
            $periods[] = [
                'id_periode_pinjaman' => $loanId,
                'id_pinjaman' => $loanId,
                'nomor_periode' => 1,
                'tanggal_mulai' => $config['period_start'],
                'tanggal_selesai' => $config['period_end'],
                'saldo_awal' => number_format($config['start_balance'], 2, '.', ''),
                'biaya_administrasi' => number_format($config['admin'], 2, '.', ''),
                'status_biaya' => 'dibayar',
                'saldo_akhir' => $loans[$loanId]['remaining'],
                'status' => $loanId === 4 ? 'lunas' : 'berjalan',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ];

            $dueBase = new \DateTimeImmutable($config['start_due']);

            for ($n = 1; $n <= $config['tenor']; $n++) {
                $principal = $config['principal'];
                $service = $config['service'];
                $adminFee = $n === 1 ? $config['admin'] : 0.0;
                $total = $principal + $service + $adminFee;
                $isPaid = $n <= ($paidCountByLoan[$loanId] ?? 0);

                $due = $dueBase
                    ->modify('+' . ($n - 1) . ' months')
                    ->format('Y-m-d');

                $paidAmount = $isPaid ? $total : 0.0;

                $installments[] = [
                    'id_angsuran' => $installmentId,
                    'id_periode_pinjaman' => $loanId,
                    'nomor_angsuran' => $n,
                    'tanggal_jatuh_tempo' => $due,
                    'jumlah_pokok' => number_format($principal, 2, '.', ''),
                    'jumlah_jasa' => number_format($service, 2, '.', ''),
                    'jumlah_biaya_administrasi' => number_format($adminFee, 2, '.', ''),
                    'total_tagihan' => number_format($total, 2, '.', ''),
                    'jumlah_dibayar' => number_format($paidAmount, 2, '.', ''),
                    'sisa_tagihan' => number_format($isPaid ? 0 : $total, 2, '.', ''),
                    'status' => $isPaid
                        ? 'lunas'
                        : ($due < '2026-10-01' ? 'terlambat' : 'belum_bayar'),
                    'created_at' => self::CREATED_AT,
                    'updated_at' => self::UPDATED_AT,
                ];

                if ($isPaid) {
                    $payments[] = [
                        'id_pembayaran_pinjaman' => $paymentId,
                        'id_pinjaman' => $loanId,
                        'id_angsuran' => $installmentId,
                        'nominal' => number_format($total, 2, '.', ''),
                        'tanggal_pembayaran' => $due,
                        'metode_pembayaran' => $paymentId % 2 === 0
                            ? 'transfer'
                            : 'tunai',
                        'nomor_kwitansi' => sprintf('KW-PJM-2026-%04d', $paymentId),
                        'status' => 'terverifikasi',
                        'id_transaksi_keuangan' => $paymentFinanceId,
                        'dicatat_oleh' => $users['bendahara'],
                        'diverifikasi_oleh' => $users['admin'],
                        'diverifikasi_pada' => $due . ' 15:00:00',
                        'catatan' => 'Pembayaran angsuran terverifikasi.',
                        'created_at' => self::CREATED_AT,
                        'updated_at' => self::UPDATED_AT,
                    ];

                    $detailId = count($paymentDetails) + 1;

                    $paymentDetails[] = [
                        'id_detail_pembayaran' => $detailId++,
                        'id_pembayaran_pinjaman' => $paymentId,
                        'jenis_komponen' => 'pokok',
                        'nominal' => number_format($principal, 2, '.', ''),
                        'catatan' => 'Pengurangan pokok pinjaman.',
                    ];

                    $paymentDetails[] = [
                        'id_detail_pembayaran' => $detailId++,
                        'id_pembayaran_pinjaman' => $paymentId,
                        'jenis_komponen' => 'jasa',
                        'nominal' => number_format($service, 2, '.', ''),
                        'catatan' => 'Pendapatan jasa pinjaman.',
                    ];

                    if ($adminFee > 0) {
                        $paymentDetails[] = [
                            'id_detail_pembayaran' => $detailId,
                            'id_pembayaran_pinjaman' => $paymentId,
                            'jenis_komponen' => 'administrasi',
                            'nominal' => number_format($adminFee, 2, '.', ''),
                            'catatan' => 'Biaya administrasi periode pinjaman.',
                        ];
                    }

                    $paymentInstallments[] = $installmentId;
                    $paymentId++;
                    $paymentFinanceId++;
                }

                $installmentId++;
            }
        }

        $pendingPaymentId = count($payments) + 1;

        $payments[] = [
            'id_pembayaran_pinjaman' => $pendingPaymentId,
            'id_pinjaman' => 8,
            'id_angsuran' => null,
            'nominal' => '750000.00',
            'tanggal_pembayaran' => '2026-09-25',
            'metode_pembayaran' => 'transfer',
            'nomor_kwitansi' => sprintf('KW-PJM-2026-%04d', $pendingPaymentId),
            'status' => 'menunggu_verifikasi',
            'id_transaksi_keuangan' => null,
            'dicatat_oleh' => $users['bendahara'],
            'diverifikasi_oleh' => null,
            'diverifikasi_pada' => null,
            'catatan' => 'Pembayaran skema fleksibel yang menunggu verifikasi.',
            'created_at' => self::CREATED_AT,
            'updated_at' => self::UPDATED_AT,
        ];

        $paymentDetails[] = [
            'id_detail_pembayaran' => count($paymentDetails) + 1,
            'id_pembayaran_pinjaman' => $pendingPaymentId,
            'jenis_komponen' => 'pokok',
            'nominal' => '700000.00',
            'catatan' => 'Alokasi pokok yang diajukan, belum diverifikasi.',
        ];

        $paymentDetails[] = [
            'id_detail_pembayaran' => count($paymentDetails) + 1,
            'id_pembayaran_pinjaman' => $pendingPaymentId,
            'jenis_komponen' => 'jasa',
            'nominal' => '50000.00',
            'catatan' => 'Alokasi jasa yang diajukan, belum diverifikasi.',
        ];

        return compact(
            'types',
            'loans',
            'approvalRows',
            'disbursements',
            'periods',
            'installments',
            'payments',
            'paymentDetails'
        );
    }

    private function buildBusinessPlan(array $users): array
    {
        $categories = [
            [1, 'Beras dan Pangan Pokok'],
            [2, 'Sembako'],
            [3, 'Minuman'],
            [4, 'Pertanian'],
            [5, 'Kebutuhan Rumah Tangga'],
        ];

        $products = [
            1 => [
                'code' => 'BR-001',
                'name' => 'Beras Premium 5 Kg',
                'category' => 1,
                'unit' => 'karung',
                'sell' => 78000.00,
                'cost' => 65000.00,
            ],
            2 => [
                'code' => 'BR-002',
                'name' => 'Beras Medium 5 Kg',
                'category' => 1,
                'unit' => 'karung',
                'sell' => 68000.00,
                'cost' => 57000.00,
            ],
            3 => [
                'code' => 'SB-001',
                'name' => 'Minyak Goreng 1 Liter',
                'category' => 2,
                'unit' => 'botol',
                'sell' => 17000.00,
                'cost' => 14500.00,
            ],
            4 => [
                'code' => 'SB-002',
                'name' => 'Gula Pasir 1 Kg',
                'category' => 2,
                'unit' => 'pak',
                'sell' => 16000.00,
                'cost' => 13500.00,
            ],
            5 => [
                'code' => 'SB-003',
                'name' => 'Telur Ayam',
                'category' => 2,
                'unit' => 'kg',
                'sell' => 29000.00,
                'cost' => 26000.00,
            ],
            6 => [
                'code' => 'SB-004',
                'name' => 'Tepung Terigu 1 Kg',
                'category' => 2,
                'unit' => 'pak',
                'sell' => 12500.00,
                'cost' => 10000.00,
            ],
            7 => [
                'code' => 'MN-001',
                'name' => 'Air Mineral 1 Dus',
                'category' => 3,
                'unit' => 'dus',
                'sell' => 48000.00,
                'cost' => 39000.00,
            ],
            8 => [
                'code' => 'PT-001',
                'name' => 'Pupuk Organik 5 Kg',
                'category' => 4,
                'unit' => 'sak',
                'sell' => 32000.00,
                'cost' => 26000.00,
            ],
        ];

        $purchaseLines = [
            1 => [[1, 50], [2, 40], [3, 50]],
            2 => [[4, 40], [5, 30]],
            3 => [[6, 40], [7, 20]],
            4 => [[8, 25], [1, 30], [3, 30]],
            5 => [[2, 30], [5, 25], [7, 20]],
            6 => [[4, 25], [6, 30], [8, 20]],
        ];

        $saleDefinitions = [
            1 => ['member' => 1, 'buyer' => null, 'lines' => [[1, 2], [3, 3]]],
            2 => ['member' => 2, 'buyer' => null, 'lines' => [[2, 3], [4, 2]]],
            3 => ['member' => 3, 'buyer' => null, 'lines' => [[5, 2], [6, 3]]],
            4 => ['member' => 4, 'buyer' => null, 'lines' => [[7, 2], [3, 4]]],
            5 => ['member' => null, 'buyer' => 'Warung Makmur', 'lines' => [[1, 4], [2, 4]]],
            6 => ['member' => 5, 'buyer' => null, 'lines' => [[8, 3], [6, 2]]],
            7 => ['member' => 6, 'buyer' => null, 'lines' => [[1, 3], [4, 3]]],
            8 => ['member' => 7, 'buyer' => null, 'lines' => [[2, 2], [5, 3]]],
            9 => ['member' => null, 'buyer' => 'Toko Sari', 'lines' => [[7, 4], [8, 3]]],
            10 => ['member' => 8, 'buyer' => null, 'lines' => [[3, 5], [6, 4]]],
            11 => ['member' => 9, 'buyer' => null, 'lines' => [[1, 2], [5, 2]]],
            12 => ['member' => 10, 'buyer' => null, 'lines' => [[2, 3], [4, 2]]],
        ];

        $stocks = array_fill(1, count($products), 0.0);

        $purchaseOrders = [];
        $purchaseDetailRows = [];
        $detailPurchaseId = 1;

        foreach ($purchaseLines as $purchaseId => $lines) {
            $total = 0.0;

            foreach ($lines as [$productId, $quantity]) {
                $cost = $products[$productId]['cost'];
                $subtotal = $quantity * $cost;

                $total += $subtotal;
                $stocks[$productId] += $quantity;

                $purchaseDetailRows[] = [
                    'id_detail_pembelian' => $detailPurchaseId++,
                    'id_pembelian_barang' => $purchaseId,
                    'id_barang' => $productId,
                    'kuantitas' => number_format($quantity, 3, '.', ''),
                    'harga_satuan' => number_format($cost, 2, '.', ''),
                    'subtotal' => number_format($subtotal, 2, '.', ''),
                ];
            }

            $purchaseOrders[$purchaseId] = [
                'id_pembelian_barang' => $purchaseId,
                'nomor_pembelian' => sprintf('BELI-2026-%04d', $purchaseId),
                'tanggal_pembelian' => sprintf(
                    '2026-%02d-%02d',
                    1 + $purchaseId,
                    5 + $purchaseId
                ),
                'nama_pemasok' => [
                    'CV Pangan Jaya',
                    'UD Sumber Rezeki',
                    'Distributor Mitra Tani',
                ][$purchaseId % 3],
                'total_pembelian' => number_format($total, 2, '.', ''),
                'status' => 'selesai',
                'id_transaksi_keuangan' => 72 + $purchaseId,
                'dicatat_oleh' => $users['bendahara'],
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ];
        }

        $sales = [];
        $saleDetailRows = [];
        $detailSalesId = 1;

        foreach ($saleDefinitions as $saleId => $definition) {
            $total = 0.0;

            foreach ($definition['lines'] as [$productId, $quantity]) {
                $product = $products[$productId];
                $sell = $product['sell'];
                $cost = $product['cost'];

                $subtotalSales = $quantity * $sell;
                $subtotalHpp = $quantity * $cost;

                $total += $subtotalSales;
                $stocks[$productId] -= $quantity;

                $saleDetailRows[] = [
                    'id_detail_penjualan' => $detailSalesId++,
                    'id_penjualan_barang' => $saleId,
                    'id_barang' => $productId,
                    'kuantitas' => number_format($quantity, 3, '.', ''),
                    'harga_jual_satuan' => number_format($sell, 2, '.', ''),
                    'biaya_perolehan_satuan' => number_format($cost, 2, '.', ''),
                    'subtotal_penjualan' => number_format($subtotalSales, 2, '.', ''),
                    'subtotal_hpp' => number_format($subtotalHpp, 2, '.', ''),
                ];
            }

            $sales[$saleId] = [
                'id_penjualan_barang' => $saleId,
                'nomor_penjualan' => sprintf('JUAL-2026-%04d', $saleId),
                'tanggal_penjualan' => sprintf(
                    '2026-%02d-%02d',
                    3 + (($saleId - 1) % 7),
                    4 + ($saleId % 20)
                ),
                'id_anggota' => $definition['member'],
                'nama_pembeli' => $definition['buyer'],
                'total_penjualan' => number_format($total, 2, '.', ''),
                'status' => 'selesai',
                'id_transaksi_keuangan' => 78 + $saleId,
                'dicatat_oleh' => $users['bendahara'],
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ];
        }

        return compact(
            'categories',
            'products',
            'purchaseOrders',
            'purchaseDetailRows',
            'sales',
            'saleDetailRows',
            'stocks'
        );
    }

    private function writeFinancialTransaction(
        int $id,
        int $categoryId,
        string $amount,
        string $date,
        ?int $accountFrom,
        ?int $accountTo,
        ?string $referenceModule,
        ?int $referenceId,
        string $description,
        int $recorderId,
        string $method = 'transfer'
    ): void {
        $this->putById('transaksi_keuangan', 'id_transaksi_keuangan', [
            'id_transaksi_keuangan' => $id,
            'nomor_transaksi' => sprintf('TRX-2026-%05d', $id),
            'id_kategori_transaksi' => $categoryId,
            'nominal' => $amount,
            'tanggal_transaksi' => $date,
            'metode_pembayaran' => $method,
            'id_akun_kas_asal' => $accountFrom,
            'id_akun_kas_tujuan' => $accountTo,
            'referensi_modul' => $referenceModule,
            'referensi_id' => $referenceId,
            'deskripsi' => $description,
            'status' => 'dibukukan',
            'dicatat_oleh' => $recorderId,
            'diverifikasi_oleh' => $recorderId,
            'diverifikasi_pada' => $date . ' 16:00:00',
            'created_at' => self::CREATED_AT,
            'updated_at' => self::UPDATED_AT,
        ]);
    }

    private function seedSavingsTransactions(array $transactions): void
    {
        foreach ($transactions as $row) {
            unset($row['_finance_category']);

            $this->putById('transaksi_simpanan', 'id_transaksi_simpanan', $row);
        }
    }

    private function seedLoanData(array $plan, array $users): void
    {
        foreach ($plan['types'] as $id => $type) {
            $this->putById('jenis_pinjaman', 'id_jenis_pinjaman', [
                'id_jenis_pinjaman' => $id,
                'nama' => $type['nama'],
                'minimal_pinjaman' => $type['minimal'],
                'maksimal_pinjaman' => $type['maksimal'],
                'biaya_administrasi' => $type['admin'],
                'periode_biaya_bulan' => $type['periode'],
                'status' => $type['status'],
            ]);
        }

        foreach ($plan['loans'] as $id => $loan) {
            $this->putById('pinjaman', 'id_pinjaman', [
                'id_pinjaman' => $id,
                'id_anggota' => $loan['member'],
                'id_jenis_pinjaman' => $loan['type'],
                'nomor_pengajuan' => $loan['nomor'],
                'skema_pembayaran' => 'bebas',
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
                'diajukan_pada' => $loan['diajukan'],
                'disetujui_pada' => $loan['disetujui'],
                'dicairkan_pada' => $loan['dicairkan'],
                'dilunasi_pada' => $loan['dilunasi'],
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        // foreach ($plan['approvalRows'] as $row) {
        //     $this->putById('persetujuan_pinjaman', 'id_persetujuan', $row);
        // }

        foreach ($plan['disbursements'] as $row) {
            $this->putById('pencairan_pinjaman', 'id_pencairan', $row);
        }

        foreach ($plan['periods'] as $row) {
            $this->putById('periode_pinjaman', 'id_periode_pinjaman', $row);
        }

        foreach ($plan['installments'] as $row) {
            $this->putById('angsuran_pinjaman', 'id_angsuran', $row);
        }

        foreach ($plan['payments'] as $row) {
            $this->putById('pembayaran_pinjaman', 'id_pembayaran_pinjaman', $row);
        }

        foreach ($plan['paymentDetails'] as $row) {
            $this->putById('detail_pembayaran_pinjaman', 'id_detail_pembayaran', $row);
        }
    }

    private function seedBusinessData(array $plan, array $users): void
    {
        foreach ($plan['categories'] as [$id, $name]) {
            $this->putById('kategori_barang', 'id_kategori_barang', [
                'id_kategori_barang' => $id,
                'nama' => $name,
            ]);
        }

        foreach ($plan['products'] as $id => $product) {
            $this->putById('barang', 'id_barang', [
                'id_barang' => $id,
                'kode_barang' => $product['code'],
                'nama_barang' => $product['name'],
                'id_kategori_barang' => $product['category'],
                'satuan' => $product['unit'],
                'harga_jual_standar' => number_format($product['sell'], 2, '.', ''),
                'stok_saat_ini' => number_format($plan['stocks'][$id], 3, '.', ''),
                'aktif' => true,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        foreach ($plan['purchaseOrders'] as $row) {
            $this->putById('pembelian_barang', 'id_pembelian_barang', $row);
        }

        foreach ($plan['purchaseDetailRows'] as $row) {
            $this->putById('detail_pembelian_barang', 'id_detail_pembelian', $row);
        }

        foreach ($plan['sales'] as $row) {
            $this->putById('penjualan_barang', 'id_penjualan_barang', $row);
        }

        foreach ($plan['saleDetailRows'] as $row) {
            $this->putById('detail_penjualan_barang', 'id_detail_penjualan', $row);
        }
    }

    private function seedAssets(): void
    {
        $assets = [
            1 => ['AST-0001', 'Laptop Administrasi', '2023-02-10', 3, '8500000.00', '25500000.00', 4, '3000000.00', 'aktif'],
            2 => ['AST-0002', 'Printer Multifungsi', '2023-05-15', 2, '3200000.00', '6400000.00', 5, '1000000.00', 'aktif'],
            3 => ['AST-0003', 'Rak Gudang Besi', '2024-01-20', 8, '750000.00', '6000000.00', 8, '500000.00', 'aktif'],
            4 => ['AST-0004', 'Timbangan Digital', '2024-03-05', 2, '1250000.00', '2500000.00', 5, '250000.00', 'aktif'],
            5 => ['AST-0005', 'Motor Operasional', '2025-02-12', 1, '22000000.00', '22000000.00', 8, '2750000.00', 'aktif'],
            6 => ['AST-0006', 'Mesin Sealer Kemasan', '2026-06-14', 1, '4500000.00', '4500000.00', 5, '0.00', 'aktif'],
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
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }

        $depreciations = [
            [1, 1, 2025, '6375000.00', '9375000.00', '16125000.00'],
            [2, 2, 2025, '1280000.00', '2280000.00', '4120000.00'],
            [3, 3, 2025, '750000.00', '1250000.00', '4750000.00'],
            [4, 4, 2025, '500000.00', '750000.00', '1750000.00'],
            [5, 1, 2026, '6375000.00', '15750000.00', '9750000.00'],
            [6, 2, 2026, '1280000.00', '3560000.00', '2840000.00'],
            [7, 3, 2026, '750000.00', '2000000.00', '4000000.00'],
            [8, 4, 2026, '500000.00', '1250000.00', '1250000.00'],
            [9, 5, 2026, '2750000.00', '5500000.00', '16500000.00'],
        ];

        foreach ($depreciations as [$id, $assetId, $year, $expense, $accumulated, $bookValue]) {
            $this->putById('penyusutan_aset', 'id_penyusutan_aset', [
                'id_penyusutan_aset' => $id,
                'id_aset' => $assetId,
                'tahun_buku' => $year,
                'beban_penyusutan' => $expense,
                'akumulasi_akhir' => $accumulated,
                'nilai_buku_akhir' => $bookValue,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }
    }

    private function seedShu(array $users, array $members): void
    {
        $this->putById('skema_shu', 'id_skema_shu', [
            'id_skema_shu' => 1,
            'nama_skema' => 'Skema SHU Koperasi Tahun Buku 2025',
            'tahun_buku' => 2025,
            'versi' => 1,
            'status' => 'disetujui',
            'dibuat_oleh' => $users['sekretaris'],
            'disetujui_oleh' => $users['ketua'],
            'disetujui_pada' => '2026-02-15 10:00:00',
            'created_at' => self::CREATED_AT,
            'updated_at' => self::UPDATED_AT,
        ]);

        $components = [
            [1, null, 'ANGGOTA', 'Anggota', '40.00', 'tetap', 'anggota', null, 1],
            [2, null, 'PENGURUS', 'Pengurus, Pengawas dan Karyawan', '20.00', 'per_peran', 'pengurus', null, 2],
            [3, null, 'PENDIDIKAN', 'Dana Pendidikan', '5.00', 'tetap', 'dana', null, 3],
            [4, null, 'SOSIAL', 'Dana Sosial', '3.00', 'tetap', 'dana', null, 4],
            [5, null, 'PEMBANGUNAN', 'Dana Pembangunan Wilker', '2.00', 'tetap', 'dana', null, 5],
            [6, null, 'CADANGAN', 'Dana Cadangan', '30.00', 'tetap', 'dana', null, 6],
            [7, 1, 'ANGGOTA_SIMPANAN', 'Jasa Simpanan Anggota', '25.00', 'simpanan', 'anggota', null, 1],
            [8, 1, 'ANGGOTA_PINJAMAN', 'Jasa Pinjaman Anggota', '25.00', 'jasa_pinjaman', 'anggota', null, 2],
            [9, 1, 'ANGGOTA_PEMBELIAN', 'Partisipasi Pembelian Anggota', '50.00', 'pembelian', 'anggota', null, 3],
            [10, 2, 'PENGURUS_KARYAWAN', 'Pengurus dan Karyawan', '80.00', 'per_peran', 'pengurus', 4, 1],
            [11, 2, 'PENGAWAS', 'Pengawas', '20.00', 'per_peran', 'pengawas', 7, 2],
        ];

        foreach ($components as [$id, $parent, $code, $name, $percentage, $basis, $receiverType, $roleId, $order]) {
            $this->putById('komponen_skema_shu', 'id_komponen', [
                'id_komponen' => $id,
                'id_skema_shu' => 1,
                'id_komponen_induk' => $parent,
                'kode_komponen' => $code,
                'nama_komponen' => $name,
                'persentase' => $percentage,
                'dasar_perhitungan' => $basis,
                'jenis_penerima' => $receiverType,
                'id_peran' => $roleId,
                'urutan' => $order,
            ]);
        }

        $this->putById('periode_shu', 'id_periode_shu', [
            'id_periode_shu' => 1,
            'tahun_buku' => 2025,
            'tanggal_mulai' => '2025-01-01',
            'tanggal_selesai' => '2025-12-31',
            'id_skema_shu' => 1,
            'total_pendapatan' => '485000000.00',
            'total_beban' => '125000000.00',
            'shu_sebelum_pajak' => '360000000.00',
            'pajak_penghasilan' => '18000000.00',
            'shu_setelah_pajak' => '342000000.00',
            'status' => 'selesai',
            'tanggal_rapat' => '2026-02-10',
            'nomor_keputusan' => 'RAT-2026-001',
            'dihitung_oleh' => $users['bendahara'],
            'disetujui_oleh' => $users['ketua'],
            'disetujui_pada' => '2026-02-15 10:00:00',
            'created_at' => self::CREATED_AT,
            'updated_at' => self::UPDATED_AT,
        ]);

        $allocations = [
            [1, 1, '40.00', '342000000.00', '136800000.00'],
            [2, 2, '20.00', '342000000.00', '68400000.00'],
            [3, 3, '5.00', '342000000.00', '17100000.00'],
            [4, 4, '3.00', '342000000.00', '10260000.00'],
            [5, 5, '2.00', '342000000.00', '6840000.00'],
            [6, 6, '30.00', '342000000.00', '102600000.00'],
            [7, 7, '25.00', '136800000.00', '34200000.00'],
            [8, 8, '25.00', '136800000.00', '34200000.00'],
            [9, 9, '50.00', '136800000.00', '68400000.00'],
            [10, 10, '80.00', '68400000.00', '54720000.00'],
            [11, 11, '20.00', '68400000.00', '13680000.00'],
        ];

        foreach ($allocations as [$id, $componentId, $percentage, $basis, $nominal]) {
            $this->putById('hasil_alokasi_shu', 'id_hasil_alokasi', [
                'id_hasil_alokasi' => $id,
                'id_periode_shu' => 1,
                'id_komponen' => $componentId,
                'persentase_snapshot' => $percentage,
                'dasar_alokasi' => $basis,
                'nominal_alokasi' => $nominal,
            ]);
        }

        $activeMembers = array_merge(range(1, 12), range(16, 19));

        $savingsWeights = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 12, 12, 12, 12];
        $loanWeights = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 0, 0, 0];
        $purchaseWeights = [12, 10, 8, 7, 6, 5, 4, 3, 3, 2, 2, 1, 5, 5, 5, 5];

        $componentShares = [
            7 => $this->splitAmount(34200000.00, $savingsWeights),
            8 => $this->splitAmount(34200000.00, $loanWeights),
            9 => $this->splitAmount(68400000.00, $purchaseWeights),
        ];

        $weightSets = [
            7 => $savingsWeights,
            8 => $loanWeights,
            9 => $purchaseWeights,
        ];

        $totals = [
            7 => array_sum($savingsWeights) * 100000,
            8 => array_sum($loanWeights) * 100000,
            9 => array_sum($purchaseWeights) * 100000,
        ];

        // Definisi alokasi khusus untuk pengurus/pengawas (agar tidak duplikat record).
        $managementBonus = [
            16 => [
                'user' => $users['ketua'],
                'role' => 'pengurus',
                'component' => 10,
                'gross' => 20000000.00,
                'basis' => 54720000.00,
            ],
            17 => [
                'user' => $users['bendahara'],
                'role' => 'pengurus',
                'component' => 10,
                'gross' => 18000000.00,
                'basis' => 54720000.00,
            ],
            18 => [
                'user' => $users['sekretaris'],
                'role' => 'pengurus',
                'component' => 10,
                'gross' => 16720000.00,
                'basis' => 54720000.00,
            ],
            19 => [
                'user' => $users['pengawas'],
                'role' => 'pengawas',
                'component' => 11,
                'gross' => 13680000.00,
                'basis' => 13680000.00,
            ],
        ];

        $recipients = [];
        $detailRows = [];
        $detailId = 1;

        foreach (array_values($activeMembers) as $index => $memberId) {
            $gross = 0.0;

            // 1. Tambahkan porsi sebagai anggota biasa.
            foreach ([7, 8, 9] as $componentId) {
                $share = $componentShares[$componentId][$index];
                $gross += $share;

                $weight = $weightSets[$componentId][$index];

                $detailRows[] = [
                    'id_detail_hasil' => $detailId++,
                    'id_hasil_shu' => $memberId,
                    'id_komponen' => $componentId,
                    'nilai_basis_penerima' => number_format(
                        $weight * 100000,
                        2,
                        '.',
                        ''
                    ),
                    'total_basis_komponen' => number_format(
                        $totals[$componentId],
                        2,
                        '.',
                        ''
                    ),
                    'nominal_shu' => number_format($share, 2, '.', ''),
                ];
            }

            $jenisPenerima = 'anggota';
            $idPengguna = null;

            // 2. Tambahkan porsi tambahan sebagai pengurus/pengawas (jika bersangkutan).
            if (isset($managementBonus[$memberId])) {
                $bonus = $managementBonus[$memberId];

                $gross += $bonus['gross'];
                $jenisPenerima = $bonus['role'];
                $idPengguna = $bonus['user'];

                $detailRows[] = [
                    'id_detail_hasil' => $detailId++,
                    'id_hasil_shu' => $memberId,
                    'id_komponen' => $bonus['component'],
                    'nilai_basis_penerima' => number_format(
                        $bonus['gross'],
                        2,
                        '.',
                        ''
                    ),
                    'total_basis_komponen' => number_format(
                        $bonus['basis'],
                        2,
                        '.',
                        ''
                    ),
                    'nominal_shu' => number_format(
                        $bonus['gross'],
                        2,
                        '.',
                        ''
                    ),
                ];
            }

            $tax = round($gross * 0.10, 2);
            $otherDeduction = $memberId === 3 ? 250000.00 : 0.00;
            $net = max(0, $gross - $tax - $otherDeduction);

            $paid = [
                1 => 1500000.00,
                2 => 1250000.00,
                3 => 2000000.00,
                4 => 1750000.00,
                5 => 800000.00,
            ][$memberId] ?? 0.00;

            $paid = min($paid, $net);

            $status = $paid <= 0
                ? 'belum'
                : ($paid >= $net ? 'lunas' : 'sebagian');

            // Simpan HANYA SATU record penerima per id_anggota dengan akumulasi gross netto.
            $recipients[$memberId] = [
                'id_hasil_shu' => $memberId,
                'id_periode_shu' => 1,
                'id_anggota' => $memberId,
                'id_pengguna' => $idPengguna,
                'jenis_penerima' => $jenisPenerima,
                'nama_penerima_snapshot' => $members[$memberId]['name'],
                'nominal_shu_bruto' => number_format($gross, 2, '.', ''),
                'potongan_pajak' => number_format($tax, 2, '.', ''),
                'potongan_lain' => number_format($otherDeduction, 2, '.', ''),
                'nominal_shu_bersih' => number_format($net, 2, '.', ''),
                'total_dibayar' => number_format($paid, 2, '.', ''),
                'status_pembayaran' => $status,
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ];
        }

        foreach ($recipients as $row) {
            $this->putById('hasil_shu_penerima', 'id_hasil_shu', $row);
        }

        foreach ($detailRows as $row) {
            $this->putById('detail_hasil_shu', 'id_detail_hasil', $row);
        }

        $payouts = [
            [1, 1, '1500000.00', '2026-08-10', 'SHU-2026-0001'],
            [2, 2, '1250000.00', '2026-08-12', 'SHU-2026-0002'],
            [3, 3, '2000000.00', '2026-08-15', 'SHU-2026-0003'],
            [4, 4, '1750000.00', '2026-08-18', 'SHU-2026-0004'],
            [5, 5, '800000.00', '2026-08-20', 'SHU-2026-0005'],
        ];

        foreach ($payouts as [$id, $recipientId, $amount, $date, $reference]) {
            $this->putById('pembayaran_shu', 'id_pembayaran_shu', [
                'id_pembayaran_shu' => $id,
                'id_hasil_shu' => $recipientId,
                'nominal_pembayaran' => $amount,
                'tanggal_pembayaran' => $date,
                'metode_pembayaran' => $id % 2 === 0 ? 'transfer' : 'tunai',
                'nomor_referensi' => $reference,
                'status' => 'dibayar',
                'id_transaksi_keuangan' => 90 + $id,
                'dicatat_oleh' => $users['bendahara'],
                'diverifikasi_oleh' => $users['admin'],
                'catatan' => 'Pembayaran sebagian dari alokasi SHU tahun buku 2025.',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }
    }

    private function splitAmount(float $total, array $weights): array
    {
        $sumWeights = array_sum($weights);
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

    private function seedAuditLogs(array $users, array $roles): void
    {
        $logs = [
            [1, 'login', 'sistem', 'users', (string) $users['admin'], 'Administrator masuk ke aplikasi.'],
            [2, 'create', 'keanggotaan', 'anggota', '13', 'Pengajuan calon anggota dibuat.'],
            [3, 'verify', 'keanggotaan', 'verifikasi_keanggotaan', '1', 'Data anggota berhasil diverifikasi.'],
            [4, 'create', 'simpanan', 'transaksi_simpanan', '1', 'Setoran simpanan pokok dicatat.'],
            [5, 'approve', 'pinjaman', 'pinjaman', '1', 'Pengajuan pinjaman disetujui.'],
            [6, 'disburse', 'pinjaman', 'pencairan_pinjaman', '1', 'Pinjaman berhasil dicairkan.'],
            [7, 'create', 'keuangan', 'transaksi_keuangan', '1', 'Transaksi keuangan dibukukan.'],
            [8, 'create', 'unitusaha', 'penjualan_barang', '1', 'Penjualan barang dicatat.'],
            [9, 'calculate', 'shu', 'periode_shu', '1', 'Perhitungan SHU tahun buku 2025 diselesaikan.'],
            [10, 'payout', 'shu', 'pembayaran_shu', '1', 'Pembayaran SHU anggota dilakukan.'],
        ];

        foreach ($logs as [$id, $action, $module, $table, $dataId, $description]) {
            $roleId = $id === 1
                ? 1
                : ($id === 2 || $id === 3 ? 6 : ($id >= 5 && $id <= 6 ? 4 : 5));

            $userId = $id === 1
                ? $users['admin']
                : ($roleId === 4
                    ? $users['ketua']
                    : ($roleId === 6
                        ? $users['sekretaris']
                        : $users['bendahara']));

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
                'data_sesudahnya' => json_encode(
                    ['demo' => true, 'aksi' => $action],
                    JSON_UNESCAPED_UNICODE
                ),
                'alamat_ip' => '127.0.0.1',
                'agen_pengguna' => 'Laravel Seeder / Local Development',
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }
    }

    private function seedSystemSettings(array $users): void
    {
        $settings = [
            [1, 'nama_koperasi', 'Koperasi Sejahtera Bersama', 'teks', 'Nama resmi koperasi yang tampil pada aplikasi.'],
            [2, 'alamat_koperasi', 'Kabupaten Indramayu, Jawa Barat', 'teks', 'Alamat kantor koperasi.'],
            [3, 'email_koperasi', 'info@koperasi.test', 'teks', 'Email kontak koperasi untuk data demo.'],
            [4, 'telepon_koperasi', '0234-000000', 'teks', 'Nomor telepon kantor demo.'],
            [5, 'periode_simpanan_wajib', 'bulanan', 'teks', 'Frekuensi pembayaran simpanan wajib.'],
            [6, 'batas_pengajuan_pinjaman', '20000000', 'angka', 'Batas umum pengajuan pinjaman dalam rupiah.'],
            [7, 'verifikasi_transaksi_keuangan', 'true', 'boolean', 'Transaksi tertentu perlu verifikasi sebelum dibukukan.'],
            [8, 'mode_demo', 'true', 'boolean', 'Penanda data demo untuk lingkungan pengembangan.'],
        ];

        foreach ($settings as [$id, $key, $value, $type, $description]) {
            $this->putById('pengaturan_sistem', 'id_pengaturan', [
                'id_pengaturan' => $id,
                'kunci_pengaturan' => $key,
                'nilai_pengaturan' => $value,
                'tipe_nilai' => $type,
                'deskripsi' => $description,
                'diperbarui_oleh' => $users['admin'],
                'created_at' => self::CREATED_AT,
                'updated_at' => self::UPDATED_AT,
            ]);
        }
    }
}
