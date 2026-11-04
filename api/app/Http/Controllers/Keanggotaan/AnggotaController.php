<?php

namespace App\Http\Controllers\Keanggotaan;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class AnggotaController extends Controller
{
   public function index(Request $request): JsonResponse
{
    try {
        $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

        $items = Anggota::query()
            ->with([
                'pengguna',
                'simpanan'
            ])
            ->orderBy('id_anggota', 'desc')
            ->paginate($perPage);

        return $this->success('Data anggota berhasil diambil.', $items);
    } catch (ValidationException $e) {
        return $this->failure('Validasi gagal.', $e->errors(), 422);
    } catch (Throwable $e) {
        return $this->exceptionResponse('Gagal mengambil data anggota.', $e);
    }
}
public function verifikasiOlehSekretarisBendahara(Request $request): JsonResponse
{
    try {
        $validated = $request->validate([
            'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota']
        ]);
        $anggota= Anggota::query()->find($validated['id_anggota']);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }
        $anggota->status_keanggotaan = $anggota->pengguna->peran->nama ? 'menunggu_sp' : 'aktif';
        $anggota->save();
        return $this->success('Data anggota berhasil diperbarui. Status:'. $anggota->status_keanggotaan, $anggota);
    } catch (ValidationException $e) {
        return $this->failure('Validasi gagal.', $e->errors(), 422);
    } catch (Throwable $e) {
        return $this->exceptionResponse('Gagal mengambil data anggota.', $e);
    }
}
    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_pengguna' => ['nullable', 'integer', 'exists:users,id', Rule::unique('anggota', 'id_pengguna')],
                'nomor_anggota' => ['required', 'string', Rule::unique('anggota', 'nomor_anggota')],
                'nama_lengkap' => ['required', 'string'],
                'nik' => ['required', 'string', 'max:32', Rule::unique('anggota', 'nik')],
                'foto_ktp' => ['nullable', 'string'],
                'tempat_lahir' => ['required', 'string'],
                'tanggal_lahir' => ['required', 'date'],
                'jenis_kelamin' => ['required', 'string', 'max:30'],
                'alamat' => ['required', 'string'],
                'nomor_telepon' => ['required', 'string', 'max:30'],
                'email' => ['nullable', 'string', 'email'],
                'pekerjaan' => ['nullable', 'string'],
                'nama_perusahaan' => ['nullable', 'string'],
                'jabatan' => ['nullable', 'string'],
                'alamat_pekerjaan' => ['nullable', 'string'],
                'status_keanggotaan' => ['sometimes', 'string'],
                'diaktifkan_pada' => ['nullable', 'date'],
            ]);
            $item = Anggota::query()->create($validated);
            return $this->success('Data anggota berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data anggota.', $e);
        }
    }

    public function show(int $id_anggota): JsonResponse
    {
        try {
            $item = Anggota::query()->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }
            return $this->success('Data anggota berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail anggota.', $e);
        }
    }

    public function update(Request $request): JsonResponse
    {
        try {
            // $item = Anggota::query()->find($id_anggota);
            // if (!$item) {
            //     return $this->failure('Data anggota tidak ditemukan.', null, 404);
            // }
            $validated = $request->validate([
                 'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'id_pengguna' => ['nullable', 'integer', 'exists:users,id', Rule::unique('anggota', 'id_pengguna')->ignore($id_anggota, 'id_anggota')],
                'nomor_anggota' => ['sometimes', 'string', Rule::unique('anggota', 'nomor_anggota')->ignore($id_anggota, 'id_anggota')],
                'nama_lengkap' => ['sometimes', 'string'],
                'nik' => ['sometimes', 'string', 'max:32', Rule::unique('anggota', 'nik')->ignore($id_anggota, 'id_anggota')],
                'foto_ktp' => ['nullable', 'string'],
                'tempat_lahir' => ['required', 'string'],
                'tanggal_lahir' => ['required', 'date'],
                'jenis_kelamin' => ['required', 'string', 'max:30'],
                'alamat' => ['required', 'string'],
                'nomor_telepon' => ['required', 'string', 'max:30'],
                'email' => ['nullable', 'string', 'email'],
                'pekerjaan' => ['nullable', 'string'],
                'nama_perusahaan' => ['nullable', 'string'],
                'jabatan' => ['nullable', 'string'],
                'alamat_pekerjaan' => ['nullable', 'string'],
                'status_keanggotaan' => ['sometimes', 'string'],
                'diaktifkan_pada' => ['nullable', 'date'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data anggota berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data anggota.', $e);
        }
    }

    public function destroy(int $id_anggota): JsonResponse
    {
        try {
            $item = Anggota::query()->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data anggota berhasil dihapus.', ['id_anggota' => $id_anggota]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data anggota.', $e);
        }
    }


}
