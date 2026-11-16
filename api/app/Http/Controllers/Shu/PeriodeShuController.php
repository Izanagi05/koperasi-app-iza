<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\PeriodeShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PeriodeShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PeriodeShu::query()->orderBy('id_periode_shu', 'desc')->paginate($perPage);
            return $this->success('Data periode shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data periode shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'tahun_buku' => ['required', 'integer', 'min:0', Rule::unique('periode_shu', 'tahun_buku')],
                'tanggal_mulai' => ['required', 'date'],
                'tanggal_selesai' => ['required', 'date'],
                'id_skema_shu' => ['required', 'integer', 'exists:skema_shu,id_skema_shu'],
                'total_pendapatan' => ['sometimes', 'numeric'],
                'total_beban' => ['sometimes', 'numeric'],
                'shu_sebelum_pajak' => ['sometimes', 'numeric'],
                'pajak_penghasilan' => ['sometimes', 'numeric'],
                'shu_setelah_pajak' => ['sometimes', 'numeric'],
                'status' => ['sometimes', Rule::in(['persiapan', 'dihitung', 'diperiksa', 'disetujui', 'selesai', 'dibatalkan'])],
                'tanggal_rapat' => ['nullable', 'date'],
                'nomor_keputusan' => ['nullable', 'string'],
                'dihitung_oleh' => ['required', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            $item = PeriodeShu::query()->create($validated);
            return $this->success('Data periode shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data periode shu.', $e);
        }
    }

    public function show(int $id_periode_shu): JsonResponse
    {
        try {
            $item = PeriodeShu::query()->find($id_periode_shu);
            if (!$item) {
                return $this->failure('Data periode shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data periode shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail periode shu.', $e);
        }
    }

    public function update(Request $request, int $id_periode_shu): JsonResponse
    {
        try {
            $item = PeriodeShu::query()->find($id_periode_shu);
            if (!$item) {
                return $this->failure('Data periode shu tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'tahun_buku' => ['sometimes', 'integer', 'min:0', Rule::unique('periode_shu', 'tahun_buku')->ignore($id_periode_shu, 'id_periode_shu')],
                'tanggal_mulai' => ['sometimes', 'date'],
                'tanggal_selesai' => ['sometimes', 'date'],
                'id_skema_shu' => ['sometimes', 'integer', 'exists:skema_shu,id_skema_shu'],
                'total_pendapatan' => ['sometimes', 'numeric'],
                'total_beban' => ['sometimes', 'numeric'],
                'shu_sebelum_pajak' => ['sometimes', 'numeric'],
                'pajak_penghasilan' => ['sometimes', 'numeric'],
                'shu_setelah_pajak' => ['sometimes', 'numeric'],
                'status' => ['sometimes', Rule::in(['persiapan', 'dihitung', 'diperiksa', 'disetujui', 'selesai', 'dibatalkan'])],
                'tanggal_rapat' => ['nullable', 'date'],
                'nomor_keputusan' => ['nullable', 'string'],
                'dihitung_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data periode shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data periode shu.', $e);
        }
    }

    public function destroy(int $id_periode_shu): JsonResponse
    {
        try {
            $item = PeriodeShu::query()->find($id_periode_shu);
            if (!$item) {
                return $this->failure('Data periode shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data periode shu berhasil dihapus.', ['id_periode_shu' => $id_periode_shu]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data periode shu.', $e);
        }
    }


}
