<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\HasilAlokasiShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class HasilAlokasiShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = HasilAlokasiShu::query()->orderBy('id_hasil_alokasi', 'desc')->paginate($perPage);
            return $this->success('Data hasil alokasi shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data hasil alokasi shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            // Deteksi jika ini adalah permintaan batch kalkulasi SHU dari frontend
            if ($request->has('members') || $request->has('schemeId') || (!$request->filled('id_komponen') && ($request->filled('periodId') || $request->filled('id_periode_shu')))) {
                $user = $request->user('api');
                $userId = $user ? $user->id : 1;
                $calcResult = \App\Services\KeuanganService::processBatchShu($request->all(), $userId);
                
                $periode = \App\Models\Shu\PeriodeShu::find($calcResult['id_periode_shu']);
                $responseShape = [
                    'id' => (string) $periode->id_periode_shu,
                    'shuPeriodId' => (string) $periode->id_periode_shu,
                    'schemeId' => (string) $periode->id_skema_shu,
                    'version' => 1,
                    'operatingSurplusBeforeTax' => (float) $periode->shu_sebelum_pajak,
                    'taxesAndAdjustments' => (float) $periode->pajak_penghasilan,
                    'distributionBasis' => (float) $periode->shu_setelah_pajak,
                    'status' => 'DRAFT',
                    'allocationDifference' => 0,
                    'calculatedBy' => 'Bendahara',
                    'calculatedAt' => now()->toIso8601String(),
                ];
                return $this->success('Kalkulasi SHU berhasil diproses.', $responseShape, 201);
            }

            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_periode_shu' => ['required', 'integer', 'exists:periode_shu,id_periode_shu'],
                'id_komponen' => ['required', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('hasil_alokasi_shu', 'id_komponen')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))],
                'persentase_snapshot' => ['required', 'numeric'],
                'dasar_alokasi' => ['required', 'numeric'],
                'nominal_alokasi' => ['required', 'numeric'],
            ]);
            $item = HasilAlokasiShu::query()->create($validated);
            return $this->success('Data hasil alokasi shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data hasil alokasi shu.', $e);
        }
    }

    public function show(int $id_hasil_alokasi): JsonResponse
    {
        try {
            $item = HasilAlokasiShu::query()->find($id_hasil_alokasi);
            if (!$item) {
                return $this->failure('Data hasil alokasi shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data hasil alokasi shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail hasil alokasi shu.', $e);
        }
    }

    public function update(Request $request, int $id_hasil_alokasi): JsonResponse
    {
        try {
            $item = HasilAlokasiShu::query()->find($id_hasil_alokasi);
            if (!$item) {
                return $this->failure('Data hasil alokasi shu tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_periode_shu' => ['sometimes', 'integer', 'exists:periode_shu,id_periode_shu'],
                'id_komponen' => ['sometimes', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('hasil_alokasi_shu', 'id_komponen')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))->ignore($id_hasil_alokasi, 'id_hasil_alokasi')],
                'persentase_snapshot' => ['sometimes', 'numeric'],
                'dasar_alokasi' => ['sometimes', 'numeric'],
                'nominal_alokasi' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data hasil alokasi shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data hasil alokasi shu.', $e);
        }
    }

    public function destroy(int $id_hasil_alokasi): JsonResponse
    {
        try {
            $item = HasilAlokasiShu::query()->find($id_hasil_alokasi);
            if (!$item) {
                return $this->failure('Data hasil alokasi shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data hasil alokasi shu berhasil dihapus.', ['id_hasil_alokasi' => $id_hasil_alokasi]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data hasil alokasi shu.', $e);
        }
    }


}
