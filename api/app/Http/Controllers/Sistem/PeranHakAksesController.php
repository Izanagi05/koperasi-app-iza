<?php

namespace App\Http\Controllers\Sistem;

use App\Http\Controllers\Controller;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;
use Throwable;

class PeranHakAksesController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = DB::table('peran_hak_akses')->orderBy('id_peran')->orderBy('id_hak_akses')->paginate($perPage);
            return $this->success('Data peran hak akses berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) { return $this->exceptionResponse('Gagal mengambil data peran hak akses.', $e); }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $data = $request->validate([
                'id_peran' => ['required', 'integer', 'exists:peran,id_peran'],
                'id_hak_akses' => ['required', 'integer', 'exists:hak_akses,id_hak_akses'],
            ]);
            $exists = DB::table('peran_hak_akses')->where('id_peran', $data['id_peran'])->where('id_hak_akses', $data['id_hak_akses'])->exists();
            if ($exists) return $this->failure('Relasi peran dan hak akses sudah tersedia.', ['id_hak_akses' => ['Relasi duplikat.']], 422);
            DB::table('peran_hak_akses')->insert($data);
            return $this->success('Relasi peran dan hak akses berhasil ditambahkan.', $data, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) { return $this->exceptionResponse('Gagal menambahkan relasi peran dan hak akses.', $e); }
    }

    public function show(int $id_peran, int $id_hak_akses): JsonResponse
    {
        try {
            $item = DB::table('peran_hak_akses')->where('id_peran', $id_peran)->where('id_hak_akses', $id_hak_akses)->first();
            if (!$item) return $this->failure('Relasi peran dan hak akses tidak ditemukan.', null, 404);
            return $this->success('Relasi peran dan hak akses berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) { return $this->exceptionResponse('Gagal mengambil detail relasi peran dan hak akses.', $e); }
    }

    public function update(Request $request, int $id_peran, int $id_hak_akses): JsonResponse
    {
        try {
            $old = DB::table('peran_hak_akses')->where('id_peran', $id_peran)->where('id_hak_akses', $id_hak_akses);
            if (!$old->exists()) return $this->failure('Relasi peran dan hak akses tidak ditemukan.', null, 404);
            $newData = $request->validate([
                'id_peran' => ['required', 'integer', 'exists:peran,id_peran'],
                'id_hak_akses' => ['required', 'integer', 'exists:hak_akses,id_hak_akses'],
            ]);
            $duplicate = DB::table('peran_hak_akses')->where('id_peran', $newData['id_peran'])->where('id_hak_akses', $newData['id_hak_akses'])->where(function ($q) use ($id_peran, $id_hak_akses) { $q->where('id_peran', '!=', $id_peran)->orWhere('id_hak_akses', '!=', $id_hak_akses); })->exists();
            if ($duplicate) return $this->failure('Relasi baru sudah tersedia.', ['id_hak_akses' => ['Relasi duplikat.']], 422);
            DB::transaction(function () use ($id_peran, $id_hak_akses, $newData) { DB::table('peran_hak_akses')->where('id_peran', $id_peran)->where('id_hak_akses', $id_hak_akses)->delete(); DB::table('peran_hak_akses')->insert($newData); });
            return $this->success('Relasi peran dan hak akses berhasil diperbarui.', $newData);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) { return $this->exceptionResponse('Gagal memperbarui relasi peran dan hak akses.', $e); }
    }

    public function destroy(int $id_peran, int $id_hak_akses): JsonResponse
    {
        try {
            $deleted = DB::table('peran_hak_akses')->where('id_peran', $id_peran)->where('id_hak_akses', $id_hak_akses)->delete();
            if (!$deleted) return $this->failure('Relasi peran dan hak akses tidak ditemukan.', null, 404);
            return $this->success('Relasi peran dan hak akses berhasil dihapus.', ['id_peran' => $id_peran, 'id_hak_akses' => $id_hak_akses]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) { return $this->exceptionResponse('Gagal menghapus relasi peran dan hak akses.', $e); }
    }
}
