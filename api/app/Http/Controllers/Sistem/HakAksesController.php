<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use App\Models\Sistem\HakAkses;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class HakAksesController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = HakAkses::query()->orderBy('id_hak_akses', 'desc')->paginate($perPage);
            return $this->success('Data hak akses berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data hak akses.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kode' => ['required', 'string', Rule::unique('hak_akses', 'kode')],
                'nama' => ['required', 'string'],
                'modul' => ['required', 'string'],
                'aksi' => ['required', 'string'],
            ]);
            $item = HakAkses::query()->create($validated);
            return $this->success('Data hak akses berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data hak akses.', $e);
        }
    }

    public function show(int $id_hak_akses): JsonResponse
    {
        try {
            $item = HakAkses::query()->find($id_hak_akses);
            if (!$item) {
                return $this->failure('Data hak akses tidak ditemukan.', null, 404);
            }
            return $this->success('Data hak akses berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail hak akses.', $e);
        }
    }

    public function update(Request $request, int $id_hak_akses): JsonResponse
    {
        try {
            $item = HakAkses::query()->find($id_hak_akses);
            if (!$item) {
                return $this->failure('Data hak akses tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'kode' => ['sometimes', 'string', Rule::unique('hak_akses', 'kode')->ignore($id_hak_akses, 'id_hak_akses')],
                'nama' => ['sometimes', 'string'],
                'modul' => ['sometimes', 'string'],
                'aksi' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data hak akses berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data hak akses.', $e);
        }
    }

    public function destroy(int $id_hak_akses): JsonResponse
    {
        try {
            $item = HakAkses::query()->find($id_hak_akses);
            if (!$item) {
                return $this->failure('Data hak akses tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data hak akses berhasil dihapus.', ['id_hak_akses' => $id_hak_akses]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data hak akses.', $e);
        }
    }


}
