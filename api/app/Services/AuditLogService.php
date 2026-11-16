<?php

namespace App\Services;

use App\Models\Sistem\Peran;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditLogService
{
    /**
     * Catat aktivitas penting ke tabel log_audit.
     */
    public static function record(
        string $aksi,
        string $modul,
        string $namaTabel,
        string|int|null $idData,
        string $deskripsi,
        array $sebelumnya = [],
        array $sesudahnya = [],
        ?User $actor = null,
        ?Request $request = null
    ): void {
        try {
            $user = $actor ?? auth('api')->user();
            $req = $request ?? request();

            $idPengguna = $user ? (int) $user->getKey() : 1;
            $idPeran = ($user && $user->id_peran) ? (int) $user->id_peran : Peran::idByName('admin', 1);

            DB::table('log_audit')->insert([
                'id_pengguna' => $idPengguna,
                'id_peran' => $idPeran,
                'aksi' => strtoupper($aksi),
                'modul' => strtolower($modul),
                'nama_tabel' => strtolower($namaTabel),
                'id_data' => $idData !== null ? (string) $idData : null,
                'deskripsi' => $deskripsi,
                'data_sebelumnya' => !empty($sebelumnya) ? json_encode($sebelumnya, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
                'data_sesudahnya' => !empty($sesudahnya) ? json_encode($sesudahnya, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
                'alamat_ip' => $req ? $req->ip() : '127.0.0.1',
                'agen_pengguna' => $req ? substr((string) $req->userAgent(), 0, 500) : 'system',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Illuminate\Database\QueryException $e) {
            if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'log_audit_pkey')) {
                NomorUnikService::syncSequence('log_audit', 'id_log_audit');
            }
        } catch (\Throwable $e) {
            // Best-effort audit logging fallback
        }
    }
}
