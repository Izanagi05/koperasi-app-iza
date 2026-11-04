<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use App\Models\Sistem\LogAudit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class LogAuditController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = LogAudit::query()->orderBy('id_log_audit', 'desc')->paginate($perPage);
            return $this->success('Data log audit berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data log audit.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_pengguna' => ['required', 'integer', 'exists:users,id'],
                'id_peran' => ['required', 'integer', 'exists:peran,id_peran'],
                'aksi' => ['required', 'string'],
                'modul' => ['required', 'string'],
                'nama_tabel' => ['required', 'string'],
                'id_data' => ['nullable', 'string', 'max:100'],
                'deskripsi' => ['nullable', 'string'],
                'data_sebelumnya' => ['nullable', 'array'],
                'data_sesudahnya' => ['nullable', 'array'],
                'alamat_ip' => ['nullable', 'string', 'max:45'],
                'agen_pengguna' => ['nullable', 'string'],
            ]);
            $item = LogAudit::query()->create($validated);
            return $this->success('Data log audit berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data log audit.', $e);
        }
    }

    public function show(int $id_log_audit): JsonResponse
    {
        try {
            $item = LogAudit::query()->find($id_log_audit);
            if (!$item) {
                return $this->failure('Data log audit tidak ditemukan.', null, 404);
            }
            return $this->success('Data log audit berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail log audit.', $e);
        }
    }

    public function update(Request $request, int $id_log_audit): JsonResponse
    {
        try {
            $item = LogAudit::query()->find($id_log_audit);
            if (!$item) {
                return $this->failure('Data log audit tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_pengguna' => ['sometimes', 'integer', 'exists:users,id'],
                'id_peran' => ['sometimes', 'integer', 'exists:peran,id_peran'],
                'aksi' => ['sometimes', 'string'],
                'modul' => ['sometimes', 'string'],
                'nama_tabel' => ['sometimes', 'string'],
                'id_data' => ['nullable', 'string', 'max:100'],
                'deskripsi' => ['nullable', 'string'],
                'data_sebelumnya' => ['nullable', 'array'],
                'data_sesudahnya' => ['nullable', 'array'],
                'alamat_ip' => ['nullable', 'string', 'max:45'],
                'agen_pengguna' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data log audit berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data log audit.', $e);
        }
    }

    public function destroy(int $id_log_audit): JsonResponse
    {
        try {
            $item = LogAudit::query()->find($id_log_audit);
            if (!$item) {
                return $this->failure('Data log audit tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data log audit berhasil dihapus.', ['id_log_audit' => $id_log_audit]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data log audit.', $e);
        }
    }


}
