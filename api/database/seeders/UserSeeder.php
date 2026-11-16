<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends BaseModularSeeder
{
    public function run(): void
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

        foreach ($people as $person) {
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
        }
    }
}
