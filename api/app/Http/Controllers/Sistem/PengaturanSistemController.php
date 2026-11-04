<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use App\Models\Sistem\PengaturanSistem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PengaturanSistemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PengaturanSistem::query()->orderBy('id_pengaturan', 'desc')->paginate($perPage);
            return $this->success('Data pengaturan sistem berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pengaturan sistem.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kunci_pengaturan' => ['required', 'string', Rule::unique('pengaturan_sistem', 'kunci_pengaturan')],
                'nilai_pengaturan' => ['nullable', 'string'],
                'tipe_nilai' => ['sometimes', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'diperbarui_oleh' => ['nullable', 'integer', 'exists:users,id'],
            ]);
            $item = PengaturanSistem::query()->create($validated);
            return $this->success('Data pengaturan sistem berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pengaturan sistem.', $e);
        }
    }

    public function show(int $id_pengaturan): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->find($id_pengaturan);
            if (!$item) {
                return $this->failure('Data pengaturan sistem tidak ditemukan.', null, 404);
            }
            return $this->success('Data pengaturan sistem berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pengaturan sistem.', $e);
        }
    }

    public function update(Request $request, int $id_pengaturan): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->find($id_pengaturan);
            if (!$item) {
                return $this->failure('Data pengaturan sistem tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'kunci_pengaturan' => ['sometimes', 'string', Rule::unique('pengaturan_sistem', 'kunci_pengaturan')->ignore($id_pengaturan, 'id_pengaturan')],
                'nilai_pengaturan' => ['nullable', 'string'],
                'tipe_nilai' => ['sometimes', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'diperbarui_oleh' => ['nullable', 'integer', 'exists:users,id'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data pengaturan sistem berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pengaturan sistem.', $e);
        }
    }

    public function destroy(int $id_pengaturan): JsonResponse
    {
        try {
            $item = PengaturanSistem::query()->find($id_pengaturan);
            if (!$item) {
                return $this->failure('Data pengaturan sistem tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data pengaturan sistem berhasil dihapus.', ['id_pengaturan' => $id_pengaturan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pengaturan sistem.', $e);
        }
    }


}
