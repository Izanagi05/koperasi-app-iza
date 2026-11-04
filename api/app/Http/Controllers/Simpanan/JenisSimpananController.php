<?php

namespace App\Http\Controllers\Simpanan;

use App\Http\Controllers\Controller;
use App\Models\Simpanan\JenisSimpanan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class JenisSimpananController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = JenisSimpanan::query()->orderBy('id_jenis_simpanan', 'desc')->paginate($perPage);
            return $this->success('Data jenis simpanan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data jenis simpanan.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kode' => ['required', 'string', Rule::unique('jenis_simpanan', 'kode')],
                'nama' => ['required', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'nominal_standar' => ['nullable', 'numeric'],
                'wajib_dibayar' => ['sometimes', 'boolean'],
                'status_aktif' => ['sometimes', 'boolean'],
            ]);
            $item = JenisSimpanan::query()->create($validated);
            return $this->success('Data jenis simpanan berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data jenis simpanan.', $e);
        }
    }

    public function show(int $id_jenis_simpanan): JsonResponse
    {
        try {
            $item = JenisSimpanan::query()->find($id_jenis_simpanan);
            if (!$item) {
                return $this->failure('Data jenis simpanan tidak ditemukan.', null, 404);
            }
            return $this->success('Data jenis simpanan berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail jenis simpanan.', $e);
        }
    }

    public function update(Request $request, int $id_jenis_simpanan): JsonResponse
    {
        try {
            $item = JenisSimpanan::query()->find($id_jenis_simpanan);
            if (!$item) {
                return $this->failure('Data jenis simpanan tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'kode' => ['sometimes', 'string', Rule::unique('jenis_simpanan', 'kode')->ignore($id_jenis_simpanan, 'id_jenis_simpanan')],
                'nama' => ['sometimes', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'nominal_standar' => ['nullable', 'numeric'],
                'wajib_dibayar' => ['sometimes', 'boolean'],
                'status_aktif' => ['sometimes', 'boolean'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data jenis simpanan berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data jenis simpanan.', $e);
        }
    }

    public function destroy(int $id_jenis_simpanan): JsonResponse
    {
        try {
            $item = JenisSimpanan::query()->find($id_jenis_simpanan);
            if (!$item) {
                return $this->failure('Data jenis simpanan tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data jenis simpanan berhasil dihapus.', ['id_jenis_simpanan' => $id_jenis_simpanan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data jenis simpanan.', $e);
        }
    }


}
