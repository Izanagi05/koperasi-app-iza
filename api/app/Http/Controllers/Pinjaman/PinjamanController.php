<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\Pinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $query = Pinjaman::query();
            $user = $request->user('api');
            $role = $user?->getAttribute('role');

            if (!is_string($role) || trim($role) === '') {
                $roleId = $user?->getAttribute('id_peran');
                $role = $roleId
                    ? DB::table('peran')->where('id_peran', $roleId)->value('nama')
                    : null;
            }

            $role = is_string($role) ? strtolower(trim($role)) : '';
            $isPengelola = in_array(
                $role,
                ['admin', 'ketua', 'bendahara', 'sekretaris', 'pengawas'],
                true,
            );

            if (!$isPengelola) {
                $anggota = $user?->anggota;

                if ($anggota) {
                    $query->where('id_anggota', $anggota->id_anggota);
                } else {
                    $query->whereRaw('1 = 0');
                }
            }

            $items = $query->orderBy('id_pinjaman', 'desc')->with('anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan', 'jenisPinjaman:id_jenis_pinjaman,nama', 'periode')->paginate($perPage);
            return $this->success('Data pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'id_jenis_pinjaman' => ['required', 'integer', 'exists:jenis_pinjaman,id_jenis_pinjaman'],
                'nomor_pengajuan' => ['required', 'string', Rule::unique('pinjaman', 'nomor_pengajuan')],
                'skema_pembayaran' => ['required', 'string'],
                'jumlah_pokok_pengajuan' => ['required', 'numeric'],
                'jumlah_pokok_disetujui' => ['nullable', 'numeric'],
                'tenor_bulan_diajukan' => ['required', 'integer', 'min:0'],
                'tenor_bulan_disetujui' => ['nullable', 'integer', 'min:0'],
                'tujuan' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'total_kewajiban' => ['sometimes', 'numeric'],
                'sisa_pinjaman' => ['sometimes', 'numeric'],
                'diubah_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'tanggal_pengajuan' => ['required', 'date'],
                'diajukan_pada' => ['nullable', 'date'],
                'disetujui_pada' => ['nullable', 'date'],
                'dicairkan_pada' => ['nullable', 'date'],
                'dilunasi_pada' => ['nullable', 'date'],
            ]);
            $item = Pinjaman::query()->create($validated);
            return $this->success('Data pinjaman berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pinjaman.', $e);
        }
    }

    public function show(int $id_pinjaman): JsonResponse
    {
        try {
            $item = Pinjaman::query()->find($id_pinjaman);
            if (!$item) {
                return $this->failure('Data pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $item = Pinjaman::query()->find($id_pinjaman);
            if (!$item) {
                return $this->failure('Data pinjaman tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_anggota' => ['sometimes', 'integer', 'exists:anggota,id_anggota'],
                'id_jenis_pinjaman' => ['sometimes', 'integer', 'exists:jenis_pinjaman,id_jenis_pinjaman'],
                'nomor_pengajuan' => ['sometimes', 'string', Rule::unique('pinjaman', 'nomor_pengajuan')->ignore($id_pinjaman, 'id_pinjaman')],
                'skema_pembayaran' => ['sometimes', 'string'],
                'jumlah_pokok_pengajuan' => ['sometimes', 'numeric'],
                'jumlah_pokok_disetujui' => ['nullable', 'numeric'],
                'tenor_bulan_diajukan' => ['sometimes', 'integer', 'min:0'],
                'tenor_bulan_disetujui' => ['nullable', 'integer', 'min:0'],
                'tujuan' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'total_kewajiban' => ['sometimes', 'numeric'],
                'sisa_pinjaman' => ['sometimes', 'numeric'],
                'diubah_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'tanggal_pengajuan' => ['sometimes', 'date'],
                'diajukan_pada' => ['nullable', 'date'],
                'disetujui_pada' => ['nullable', 'date'],
                'dicairkan_pada' => ['nullable', 'date'],
                'dilunasi_pada' => ['nullable', 'date'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pinjaman.', $e);
        }
    }

    public function destroy(int $id_pinjaman): JsonResponse
    {
        try {
            $item = Pinjaman::query()->find($id_pinjaman);
            if (!$item) {
                return $this->failure('Data pinjaman tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data pinjaman berhasil dihapus.', ['id_pinjaman' => $id_pinjaman]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pinjaman.', $e);
        }
    }


}
