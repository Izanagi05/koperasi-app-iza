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
            $perPage = min(max((int) $request->query('per_page', 30), 1), 200);
            $query = LogAudit::query()->with(['pengguna:id,name,email', 'peran:id_peran,nama'])->orderBy('id_log_audit', 'desc');

            if ($request->filled('modul')) {
                $query->whereRaw('LOWER(modul) = ?', [strtolower((string) $request->query('modul'))]);
            }
            if ($request->filled('nama_tabel')) {
                $query->whereRaw('LOWER(nama_tabel) = ?', [strtolower((string) $request->query('nama_tabel'))]);
            }
            if ($request->filled('id_data')) {
                $query->where('id_data', (string) $request->query('id_data'));
            }

            $items = $query->paginate($perPage);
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
            $user = auth('api')->user();
            if (!$request->filled('id_pengguna') && $user) {
                $request->merge(['id_pengguna' => $user->id]);
            }
            if (!$request->filled('id_peran') && $user && $user->id_peran) {
                $request->merge(['id_peran' => $user->id_peran]);
            }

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
            $item = LogAudit::query()->with(['pengguna:id,name,email', 'peran:id_peran,nama'])->find($id_log_audit);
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
        return $this->failure(
            'Log audit bersifat append-only (rekam jejak permanen) dan tidak dapat diubah.',
            ['id_log_audit' => $id_log_audit],
            422
        );
    }

    public function destroy(int $id_log_audit): JsonResponse
    {
        return $this->failure(
            'Log audit bersifat append-only (rekam jejak permanen) dan tidak dapat dihapus.',
            ['id_log_audit' => $id_log_audit],
            422
        );
    }


}
