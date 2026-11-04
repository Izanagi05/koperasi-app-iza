<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use App\Models\Sistem\Peran;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PeranController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = Peran::query()->orderBy('id_peran', 'desc')->paginate($perPage);
            return $this->success('Data peran berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data peran.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama' => ['required', 'string', Rule::unique('peran', 'nama')],
                'deskripsi' => ['nullable', 'string'],
            ]);
            $item = Peran::query()->create($validated);
            return $this->success('Data peran berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data peran.', $e);
        }
    }

    public function show(int $id_peran): JsonResponse
    {
        try {
            $item = Peran::query()->find($id_peran);
            if (!$item) {
                return $this->failure('Data peran tidak ditemukan.', null, 404);
            }
            return $this->success('Data peran berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail peran.', $e);
        }
    }

    public function update(Request $request, int $id_peran): JsonResponse
    {
        try {
            $item = Peran::query()->find($id_peran);
            if (!$item) {
                return $this->failure('Data peran tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nama' => ['sometimes', 'string', Rule::unique('peran', 'nama')->ignore($id_peran, 'id_peran')],
                'deskripsi' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data peran berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data peran.', $e);
        }
    }

    public function destroy(int $id_peran): JsonResponse
    {
        try {
            $item = Peran::query()->find($id_peran);
            if (!$item) {
                return $this->failure('Data peran tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data peran berhasil dihapus.', ['id_peran' => $id_peran]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data peran.', $e);
        }
    }


}
