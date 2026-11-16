<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class PenggunaController extends Controller
{
    /**
     * Menampilkan daftar seluruh pengguna untuk panel admin (Ketua, Sekretaris, Admin).
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $users = User::query()
                ->with(['peran', 'anggota'])
                ->orderBy('id', 'asc')
                ->get();

            $data = $users->map(function ($u) {
                $roleName = $u->peran?->nama ?? 'anggota';
                $emailPrefix = strstr($u->email, '@', true) ?: $u->email;

                return [
                    'id' => (string) $u->id,
                    'name' => $u->name,
                    'username' => $emailPrefix,
                    'email' => $u->email,
                    'role' => $roleName,
                    'isActive' => $u->status === 'aktif',
                    'memberId' => $u->anggota ? (string) $u->anggota->id_anggota : null,
                    'source' => 'REGISTERED',
                ];
            });

            return $this->success('Data pengguna berhasil diambil.', $data);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pengguna.', $e);
        }
    }

    /**
     * Mengubah status aktif/non-aktif akun pengguna.
     */
    public function updateStatus(Request $request, int|string $id): JsonResponse
    {
        try {
            $user = User::query()->with(['peran', 'anggota'])->find($id);

            if (!$user) {
                return $this->failure('Pengguna tidak ditemukan.', null, 404);
            }

            $isActive = $request->boolean('isActive');
            $user->status = $isActive ? 'aktif' : 'non-aktif';
            $user->save();

            $roleName = $user->peran?->nama ?? 'anggota';
            $emailPrefix = strstr($user->email, '@', true) ?: $user->email;

            $data = [
                'id' => (string) $user->id,
                'name' => $user->name,
                'username' => $emailPrefix,
                'email' => $user->email,
                'role' => $roleName,
                'isActive' => $user->status === 'aktif',
                'memberId' => $user->anggota ? (string) $user->anggota->id_anggota : null,
                'source' => 'REGISTERED',
            ];

            return $this->success('Status pengguna berhasil diperbarui.', $data);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui status pengguna.', $e);
        }
    }
}
