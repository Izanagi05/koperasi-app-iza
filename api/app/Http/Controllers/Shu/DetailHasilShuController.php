<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\DetailHasilShu;
use App\Models\Shu\HasilShuPenerima;
use App\Models\Sistem\PengaturanSistem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class DetailHasilShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $filterId = $request->query('id_hasil_shu_penerima') ?? $request->query('id_hasil_shu');

            // Jika dipanggil untuk mengambil daftar potongan SHU (ShuDeduction[])
            if ($request->query('type') === 'deductions') {
                $penerimaQuery = HasilShuPenerima::query();
                if ($filterId) {
                    $val = (int) $filterId;
                    $penerimaQuery->where(function ($q) use ($val) {
                        $q->where('id_periode_shu', $val)->orWhere('id_hasil_shu', $val);
                    });
                }
                $taxRate = (float) (PengaturanSistem::where('kunci', 'pajak_shu_anggota_persen')->value('nilai') ?? 10.0);
                $deductions = [];
                foreach ($penerimaQuery->orderBy('id_hasil_shu')->get() as $r) {
                    if ((float) $r->potongan_pajak > 0) {
                        $deductions[] = [
                            'id' => 'TAX-' . $r->id_hasil_shu,
                            'recipientResultId' => (string) $r->id_hasil_shu,
                            'deductionRuleId' => '1',
                            'basisAmount' => (float) $r->nominal_shu_bruto,
                            'percentageSnapshot' => $taxRate,
                            'deductionAmount' => (float) $r->potongan_pajak,
                            'status' => 'APPROVED',
                            'notes' => 'Potongan PPh Final Pasal 4(2) atas SHU Anggota',
                        ];
                    }
                    if ((float) $r->potongan_lain > 0) {
                        $deductions[] = [
                            'id' => 'OTH-' . $r->id_hasil_shu,
                            'recipientResultId' => (string) $r->id_hasil_shu,
                            'deductionRuleId' => '2',
                            'basisAmount' => (float) $r->nominal_shu_bruto,
                            'percentageSnapshot' => null,
                            'deductionAmount' => (float) $r->potongan_lain,
                            'status' => 'APPROVED',
                            'notes' => 'Potongan kewajiban / pelunasan pinjaman anggota',
                        ];
                    }
                }
                return $this->success('Data potongan SHU berhasil diambil.', $deductions);
            }

            $query = DetailHasilShu::query()->with('komponen')->orderBy('id_detail_hasil', 'asc');
            if ($filterId) {
                $val = (int) $filterId;
                $query->where('id_hasil_shu', $val);
                return $this->success('Data detail hasil shu berhasil diambil.', $query->get());
            }

            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $items = $query->paginate($perPage);
            return $this->success('Data detail hasil shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data detail hasil shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_hasil_shu' => ['required', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'id_komponen' => ['required', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('detail_hasil_shu', 'id_komponen')->where(fn ($query) => $query->where('id_hasil_shu', ($uniqueValues['id_hasil_shu'] ?? null)))],
                'nilai_basis_penerima' => ['required', 'numeric'],
                'total_basis_komponen' => ['required', 'numeric'],
                'nominal_shu' => ['required', 'numeric'],
            ]);
            $item = DetailHasilShu::query()->create($validated);
            return $this->success('Data detail hasil shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data detail hasil shu.', $e);
        }
    }

    public function show(int $id_detail_hasil): JsonResponse
    {
        try {
            $item = DetailHasilShu::query()->find($id_detail_hasil);
            if (!$item) {
                return $this->failure('Data detail hasil shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data detail hasil shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail detail hasil shu.', $e);
        }
    }

    public function update(Request $request, int $id_detail_hasil): JsonResponse
    {
        try {
            $item = DetailHasilShu::query()->find($id_detail_hasil);
            if (!$item) {
                return $this->failure('Data detail hasil shu tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_hasil_shu' => ['sometimes', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'id_komponen' => ['sometimes', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('detail_hasil_shu', 'id_komponen')->where(fn ($query) => $query->where('id_hasil_shu', ($uniqueValues['id_hasil_shu'] ?? null)))->ignore($id_detail_hasil, 'id_detail_hasil')],
                'nilai_basis_penerima' => ['sometimes', 'numeric'],
                'total_basis_komponen' => ['sometimes', 'numeric'],
                'nominal_shu' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data detail hasil shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data detail hasil shu.', $e);
        }
    }

    public function destroy(int $id_detail_hasil): JsonResponse
    {
        try {
            $item = DetailHasilShu::query()->find($id_detail_hasil);
            if (!$item) {
                return $this->failure('Data detail hasil shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data detail hasil shu berhasil dihapus.', ['id_detail_hasil' => $id_detail_hasil]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data detail hasil shu.', $e);
        }
    }

    /**
     * GET /api/shu/deduction-rules
     */
    public function deductionRules(Request $request): JsonResponse
    {
        try {
            $taxRate = (float) (PengaturanSistem::where('kunci', 'pajak_shu_anggota_persen')->value('nilai') ?? 10.0);
            $rules = [
                [
                    'id' => '1',
                    'code' => 'PPH-SHU',
                    'name' => 'PPh Final Pasal 4(2) SHU Anggota',
                    'type' => 'TAX',
                    'method' => 'PERCENTAGE',
                    'percentageValue' => $taxRate,
                    'fixedAmount' => null,
                    'basis' => 'SHU_BRUTO_DI_ATAS_240RB',
                    'validFrom' => '2024-01-01',
                    'validUntil' => null,
                    'isActive' => true,
                    'legalBasis' => 'PP No. 15 Tahun 2009',
                    'appointedBy' => '1',
                ],
                [
                    'id' => '2',
                    'code' => 'POT-PINJ',
                    'name' => 'Potongan Pelunasan Tunggakan Pinjaman',
                    'type' => 'DEBT_SETTLEMENT',
                    'method' => 'FIXED_AMOUNT',
                    'percentageValue' => null,
                    'fixedAmount' => 0,
                    'basis' => 'SISA_TUNGGAKAN_PINJAMAN',
                    'validFrom' => '2024-01-01',
                    'validUntil' => null,
                    'isActive' => true,
                    'legalBasis' => 'Keputusan RAT Koperasi',
                    'appointedBy' => '1',
                ],
            ];
            return $this->success('Aturan potongan SHU berhasil diambil.', $rules);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil aturan potongan SHU.', $e);
        }
    }

    /**
     * POST /api/shu/deduction-rules & PUT /api/shu/deduction-rules/{id}
     */
    public function saveDeductionRule(Request $request, $id = null): JsonResponse
    {
        try {
            if ($request->filled('percentageValue')) {
                PengaturanSistem::updateOrCreate(
                    ['kunci' => 'pajak_shu_anggota_persen'],
                    [
                        'nilai' => (string) ((float) $request->input('percentageValue')),
                        'tipe_nilai' => 'decimal',
                        'deskripsi' => 'Persentase potongan pajak atas SHU anggota (0-100)',
                    ]
                );
            }
            $rule = [
                'id' => (string) ($id ?? $request->input('id') ?? '1'),
                'code' => (string) ($request->input('code') ?: 'PPH-SHU'),
                'name' => (string) ($request->input('name') ?: 'PPh Final SHU Anggota'),
                'type' => (string) ($request->input('type') ?: 'TAX'),
                'method' => (string) ($request->input('method') ?: 'PERCENTAGE'),
                'percentageValue' => $request->filled('percentageValue') ? (float) $request->input('percentageValue') : 10.0,
                'fixedAmount' => $request->filled('fixedAmount') ? (float) $request->input('fixedAmount') : null,
                'basis' => (string) ($request->input('basis') ?: 'SHU_BRUTO'),
                'validFrom' => (string) ($request->input('validFrom') ?: '2024-01-01'),
                'validUntil' => $request->input('validUntil'),
                'isActive' => $request->has('isActive') ? (bool) $request->boolean('isActive') : true,
                'legalBasis' => $request->input('legalBasis', 'PP No. 15 Tahun 2009'),
                'appointedBy' => '1',
            ];
            return $this->success('Aturan potongan SHU berhasil disimpan.', $rule);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menyimpan aturan potongan SHU.', $e);
        }
    }


}
