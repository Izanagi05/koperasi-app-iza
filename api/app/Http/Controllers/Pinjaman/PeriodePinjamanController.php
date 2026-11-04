<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\PeriodePinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PeriodePinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PeriodePinjaman::query()->orderBy('id_periode_pinjaman', 'desc')->paginate($perPage);
            return $this->success('Data periode pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data periode pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_pinjaman' => ['required', 'integer', 'exists:pinjaman,id_pinjaman'],
                'nomor_periode' => ['required', 'integer', 'min:0', Rule::unique('periode_pinjaman', 'nomor_periode')->where(fn ($query) => $query->where('id_pinjaman', ($uniqueValues['id_pinjaman'] ?? null)))],
                'tanggal_mulai' => ['required', 'date'],
                'tanggal_selesai' => ['required', 'date'],
                'saldo_awal' => ['required', 'numeric'],
                'biaya_administrasi' => ['sometimes', 'numeric'],
                'status_biaya' => ['sometimes', 'string'],
                'saldo_akhir' => ['nullable', 'numeric'],
                'status' => ['sometimes', 'string'],
            ]);
            $item = PeriodePinjaman::query()->create($validated);
            return $this->success('Data periode pinjaman berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data periode pinjaman.', $e);
        }
    }

    public function show(int $id_periode_pinjaman): JsonResponse
    {
        try {
            $item = PeriodePinjaman::query()->find($id_periode_pinjaman);
            if (!$item) {
                return $this->failure('Data periode pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data periode pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail periode pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_periode_pinjaman): JsonResponse
    {
        try {
            $item = PeriodePinjaman::query()->find($id_periode_pinjaman);
            if (!$item) {
                return $this->failure('Data periode pinjaman tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_pinjaman' => ['sometimes', 'integer', 'exists:pinjaman,id_pinjaman'],
                'nomor_periode' => ['sometimes', 'integer', 'min:0', Rule::unique('periode_pinjaman', 'nomor_periode')->where(fn ($query) => $query->where('id_pinjaman', ($uniqueValues['id_pinjaman'] ?? null)))->ignore($id_periode_pinjaman, 'id_periode_pinjaman')],
                'tanggal_mulai' => ['sometimes', 'date'],
                'tanggal_selesai' => ['sometimes', 'date'],
                'saldo_awal' => ['sometimes', 'numeric'],
                'biaya_administrasi' => ['sometimes', 'numeric'],
                'status_biaya' => ['sometimes', 'string'],
                'saldo_akhir' => ['nullable', 'numeric'],
                'status' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data periode pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data periode pinjaman.', $e);
        }
    }

    public function destroy(int $id_periode_pinjaman): JsonResponse
    {
        try {
            $item = PeriodePinjaman::query()->find($id_periode_pinjaman);
            if (!$item) {
                return $this->failure('Data periode pinjaman tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data periode pinjaman berhasil dihapus.', ['id_periode_pinjaman' => $id_periode_pinjaman]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data periode pinjaman.', $e);
        }
    }


}
