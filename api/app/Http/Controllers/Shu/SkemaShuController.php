<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\SkemaShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class SkemaShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = SkemaShu::query()->orderBy('id_skema_shu', 'desc')->paginate($perPage);
            return $this->success('Data skema shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data skema shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama_skema' => ['required', 'string'],
                'tahun_buku' => ['required', 'integer', 'min:0'],
                'versi' => ['sometimes', 'integer', 'min:0'],
                'status' => ['sometimes', Rule::in(['draft', 'aktif', 'disetujui', 'non-aktif'])],
                'dibuat_oleh' => ['required', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            $item = SkemaShu::query()->create($validated);
            return $this->success('Data skema shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data skema shu.', $e);
        }
    }

    public function show(int $id_skema_shu): JsonResponse
    {
        try {
            $item = SkemaShu::query()->find($id_skema_shu);
            if (!$item) {
                return $this->failure('Data skema shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data skema shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail skema shu.', $e);
        }
    }

    public function update(Request $request, int $id_skema_shu): JsonResponse
    {
        try {
            $item = SkemaShu::query()->find($id_skema_shu);
            if (!$item) {
                return $this->failure('Data skema shu tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nama_skema' => ['sometimes', 'string'],
                'tahun_buku' => ['sometimes', 'integer', 'min:0'],
                'versi' => ['sometimes', 'integer', 'min:0'],
                'status' => ['sometimes', Rule::in(['draft', 'aktif', 'disetujui', 'non-aktif'])],
                'dibuat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data skema shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data skema shu.', $e);
        }
    }

    public function destroy(int $id_skema_shu): JsonResponse
    {
        try {
            $item = SkemaShu::query()->find($id_skema_shu);
            if (!$item) {
                return $this->failure('Data skema shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data skema shu berhasil dihapus.', ['id_skema_shu' => $id_skema_shu]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data skema shu.', $e);
        }
    }


}
