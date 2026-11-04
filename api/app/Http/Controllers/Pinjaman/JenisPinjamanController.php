<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\JenisPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class JenisPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = JenisPinjaman::query()->orderBy('id_jenis_pinjaman', 'desc')->paginate($perPage);
            return $this->success('Data jenis pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data jenis pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama' => ['required', 'string'],
                'minimal_pinjaman' => ['required', 'numeric'],
                'maksimal_pinjaman' => ['required', 'numeric'],
                'biaya_administrasi' => ['sometimes', 'numeric'],
                'periode_biaya_bulan' => ['sometimes', 'integer', 'min:0'],
                'status' => ['sometimes', 'string'],
            ]);
            $item = JenisPinjaman::query()->create($validated);
            return $this->success('Data jenis pinjaman berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data jenis pinjaman.', $e);
        }
    }

    public function show(int $id_jenis_pinjaman): JsonResponse
    {
        try {
            $item = JenisPinjaman::query()->find($id_jenis_pinjaman);
            if (!$item) {
                return $this->failure('Data jenis pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data jenis pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail jenis pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_jenis_pinjaman): JsonResponse
    {
        try {
            $item = JenisPinjaman::query()->find($id_jenis_pinjaman);
            if (!$item) {
                return $this->failure('Data jenis pinjaman tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nama' => ['sometimes', 'string'],
                'minimal_pinjaman' => ['sometimes', 'numeric'],
                'maksimal_pinjaman' => ['sometimes', 'numeric'],
                'biaya_administrasi' => ['sometimes', 'numeric'],
                'periode_biaya_bulan' => ['sometimes', 'integer', 'min:0'],
                'status' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data jenis pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data jenis pinjaman.', $e);
        }
    }

    public function destroy(int $id_jenis_pinjaman): JsonResponse
    {
        try {
            $item = JenisPinjaman::query()->find($id_jenis_pinjaman);
            if (!$item) {
                return $this->failure('Data jenis pinjaman tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data jenis pinjaman berhasil dihapus.', ['id_jenis_pinjaman' => $id_jenis_pinjaman]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data jenis pinjaman.', $e);
        }
    }


}
