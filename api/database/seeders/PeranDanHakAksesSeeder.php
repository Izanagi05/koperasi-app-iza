<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\DB;

class PeranDanHakAksesSeeder extends BaseModularSeeder
{
    public function run(): void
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
                DB::table('peran_hak_akses')->updateOrInsert(
                    ['id_peran' => $roleId, 'id_hak_akses' => $idHakAkses],
                    ['id_peran' => $roleId, 'id_hak_akses' => $idHakAkses]
                );
            }
        }
    }
}
