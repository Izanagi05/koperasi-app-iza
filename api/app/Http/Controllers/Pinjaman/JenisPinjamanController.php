<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\JenisPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;


class JenisPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

            $query = DB::table('jenis_pinjaman');

            if ($request->filled('status')) {
                $query->where('status', $request->query('status'));
            } elseif ($request->has('activeOnly') && filter_var($request->query('activeOnly'), FILTER_VALIDATE_BOOLEAN)) {
                $query->where('status', 'aktif');
            }

            if ($request->filled('search')) {
                $query->where(
                    'nama',
                    'ILIKE',
                    '%' . $request->query('search') . '%'
                );
            }

            $items = $query
                ->orderByDesc('id_jenis_pinjaman')
                ->paginate($perPage);

            return $this->success('Data jenis pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil jenis pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama' => ['required', 'string', 'max:255'],
                'minimal_pinjaman' => ['required', 'numeric', 'min:0.01'],
                'maksimal_pinjaman' => ['required', 'numeric', 'min:0.01'],
                'biaya_administrasi' => ['sometimes', 'numeric', 'min:0'],
                'periode_biaya_bulan' => [
                    'sometimes',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'minimal_tenor' => ['sometimes', 'integer', 'min:1', 'max:65535'],
                'maksimal_tenor' => ['sometimes', 'integer', 'min:1', 'max:65535'],
                'persentase_jasa' => ['sometimes', 'numeric', 'min:0', 'max:100'],
                'denda_keterlambatan' => ['sometimes', 'numeric', 'min:0'],
                'status' => [
                    'sometimes',
                    'string',
                    Rule::in(['aktif', 'nonaktif']),
                ],
            ]);

            $minimal = $validated['minimal_pinjaman'];
            $maksimal = $validated['maksimal_pinjaman'];

            if ((float) $minimal > (float) $maksimal) {
                throw ValidationException::withMessages([
                    'minimal_pinjaman' => 'Minimal pinjaman tidak boleh lebih besar dari maksimal pinjaman.',
                ]);
            }

            $minTenor = $validated['minimal_tenor'] ?? 1;
            $maxTenor = $validated['maksimal_tenor'] ?? 12;
            if ($minTenor > $maxTenor) {
                throw ValidationException::withMessages([
                    'minimal_tenor' => 'Minimal tenor tidak boleh lebih besar dari maksimal tenor.',
                ]);
            }

            $id = DB::transaction(function () use ($validated) {
                return DB::table('jenis_pinjaman')->insertGetId([
                    'nama' => $validated['nama'],
                    'minimal_pinjaman' => $validated['minimal_pinjaman'],
                    'maksimal_pinjaman' => $validated['maksimal_pinjaman'],
                    'biaya_administrasi' => $validated['biaya_administrasi'] ?? 0,
                    'periode_biaya_bulan' => $validated['periode_biaya_bulan'] ?? 1,
                    'minimal_tenor' => $validated['minimal_tenor'] ?? 1,
                    'maksimal_tenor' => $validated['maksimal_tenor'] ?? 12,
                    'persentase_jasa' => $validated['persentase_jasa'] ?? 0.00,
                    'denda_keterlambatan' => $validated['denda_keterlambatan'] ?? 0.00,
                    'status' => $validated['status'] ?? 'aktif',
                ], 'id_jenis_pinjaman');
            });

            $item = DB::table('jenis_pinjaman')
                ->where('id_jenis_pinjaman', $id)
                ->first();

            return $this->success(
                'Jenis pinjaman berhasil ditambahkan.',
                $item,
                201
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan jenis pinjaman.', $e);
        }
    }

    public function show(int $id_jenis_pinjaman): JsonResponse
    {
        try {
            $item = DB::table('jenis_pinjaman')
                ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                ->first();

            if (!$item) {
                return $this->failure(
                    'Jenis pinjaman tidak ditemukan.',
                    null,
                    404
                );
            }

            return $this->success('Detail jenis pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail jenis pinjaman.', $e);
        }
    }

    public function update(
        Request $request,
        int $id_jenis_pinjaman
    ): JsonResponse {
        try {
            $validated = $request->validate([
                'nama' => ['sometimes', 'string', 'max:255'],
                'minimal_pinjaman' => ['sometimes', 'numeric', 'min:0.01'],
                'maksimal_pinjaman' => ['sometimes', 'numeric', 'min:0.01'],
                'biaya_administrasi' => ['sometimes', 'numeric', 'min:0'],
                'periode_biaya_bulan' => [
                    'sometimes',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'minimal_tenor' => ['sometimes', 'integer', 'min:1', 'max:65535'],
                'maksimal_tenor' => ['sometimes', 'integer', 'min:1', 'max:65535'],
                'persentase_jasa' => ['sometimes', 'numeric', 'min:0', 'max:100'],
                'denda_keterlambatan' => ['sometimes', 'numeric', 'min:0'],
                'status' => [
                    'sometimes',
                    'string',
                    Rule::in(['aktif', 'nonaktif']),
                ],
            ]);

            $item = DB::transaction(function () use (
                $id_jenis_pinjaman,
                $validated
            ) {
                $item = DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->lockForUpdate()
                    ->first();

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman tidak ditemukan.',
                    ]);
                }

                $minimal = $validated['minimal_pinjaman']
                    ?? $item->minimal_pinjaman;

                $maksimal = $validated['maksimal_pinjaman']
                    ?? $item->maksimal_pinjaman;

                if ((float) $minimal > (float) $maksimal) {
                    throw ValidationException::withMessages([
                        'minimal_pinjaman' => 'Minimal pinjaman tidak boleh lebih besar dari maksimal pinjaman.',
                    ]);
                }

                $minTenor = $validated['minimal_tenor'] ?? ($item->minimal_tenor ?? 1);
                $maxTenor = $validated['maksimal_tenor'] ?? ($item->maksimal_tenor ?? 12);
                if ($minTenor > $maxTenor) {
                    throw ValidationException::withMessages([
                        'minimal_tenor' => 'Minimal tenor tidak boleh lebih besar dari maksimal tenor.',
                    ]);
                }

                DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->update($validated);

                return DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->first();
            });

            return $this->success('Jenis pinjaman berhasil diperbarui.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui jenis pinjaman.', $e);
        }
    }

public function destroy(
    Request $request,
    int $id_jenis_pinjaman
): JsonResponse
    {
        try {
            DB::transaction(function () use ($id_jenis_pinjaman) {
                $item = DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->lockForUpdate()
                    ->first();

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman tidak ditemukan.',
                    ]);
                }

                $sudahDigunakan = DB::table('pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->exists();

                if ($sudahDigunakan) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman sudah digunakan. Nonaktifkan jenis pinjaman agar tidak digunakan pada pengajuan baru.',
                    ]);
                }

                DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $id_jenis_pinjaman)
                    ->delete();
            });

            return $this->success(
                'Jenis pinjaman berhasil dihapus.',
                ['id_jenis_pinjaman' => $id_jenis_pinjaman]
            );
        } catch (ValidationException $e) {
            return $this->failure('Proses penghapusan gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus jenis pinjaman.', $e);
        }
    }

    /**
     * GET /api/loan-rules
     */
    public function rules(Request $request): JsonResponse
    {
        try {
            $query = DB::table('jenis_pinjaman');
            if ($request->filled('loanProductId')) {
                $query->where('id_jenis_pinjaman', (int) $request->query('loanProductId'));
            }
            if ($request->has('activeOnly') && filter_var($request->query('activeOnly'), FILTER_VALIDATE_BOOLEAN)) {
                $query->where('status', 'aktif');
            }

            $items = $query->orderBy('id_jenis_pinjaman')->get()->map(fn ($jp) => $this->mapToPinjamanRule($jp))->values();

            return $this->success('Aturan pinjaman berhasil diambil.', $items);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil aturan pinjaman.', $e);
        }
    }

    /**
     * POST /api/loan-rules & PUT /api/loan-rules/{id}
     */
    public function saveRule(Request $request, $id = null): JsonResponse
    {
        try {
            $targetId = (int) ($id ?? $request->input('id') ?? $request->input('loanProductId') ?? 1);
            $existing = DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', $targetId)->first();

            $updateData = array_filter([
                'minimal_pinjaman' => $request->input('minimumAmount') ?? $request->input('minimal_pinjaman'),
                'maksimal_pinjaman' => $request->input('maximumAmount') ?? $request->input('maksimal_pinjaman'),
                'biaya_administrasi' => $request->input('administrationFee') ?? $request->input('biaya_administrasi'),
                'minimal_tenor' => $request->input('minimumTenorMonths') ?? $request->input('minimal_tenor'),
                'maksimal_tenor' => $request->input('maximumTenorMonths') ?? $request->input('maksimal_tenor'),
                'persentase_jasa' => $request->input('servicePercentage') ?? $request->input('persentase_jasa'),
                'denda_keterlambatan' => $request->input('lateFeeConfiguration') ?? $request->input('denda_keterlambatan'),
                'status' => $request->has('isActive') ? ($request->boolean('isActive') ? 'aktif' : 'nonaktif') : null,
            ], fn ($v) => $v !== null);

            if ($existing && !empty($updateData)) {
                DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', $targetId)->update($updateData);
            } elseif (!$existing) {
                $targetId = DB::table('jenis_pinjaman')->insertGetId(array_merge([
                    'nama' => $request->input('nama', 'Pinjaman Reguler'),
                    'minimal_pinjaman' => 500000,
                    'maksimal_pinjaman' => 10000000,
                    'biaya_administrasi' => 50000,
                    'periode_biaya_bulan' => 3,
                    'minimal_tenor' => 1,
                    'maksimal_tenor' => 12,
                    'persentase_jasa' => 1.00,
                    'denda_keterlambatan' => 0,
                    'status' => 'aktif',
                ], $updateData), 'id_jenis_pinjaman');
            }

            $fresh = DB::table('jenis_pinjaman')->where('id_jenis_pinjaman', $targetId)->first();

            return $this->success('Aturan pinjaman berhasil disimpan.', $this->mapToPinjamanRule($fresh));
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menyimpan aturan pinjaman.', $e);
        }
    }

    private function mapToPinjamanRule(object $jp): array
    {
        return [
            'id' => (string) $jp->id_jenis_pinjaman,
            'loanProductId' => (string) $jp->id_jenis_pinjaman,
            'minimumAmount' => (float) ($jp->minimal_pinjaman ?? 0),
            'maximumAmount' => (float) ($jp->maksimal_pinjaman ?? 0),
            'serviceMethod' => ((float) ($jp->persentase_jasa ?? 0)) > 0 ? 'PERCENTAGE' : 'FIXED',
            'servicePercentage' => (float) ($jp->persentase_jasa ?? 0),
            'administrationFee' => (float) ($jp->biaya_administrasi ?? 0),
            'lateFeeConfiguration' => (float) ($jp->denda_keterlambatan ?? 0),
            'minimumTenorMonths' => (int) ($jp->minimal_tenor ?? 1),
            'maximumTenorMonths' => (int) ($jp->maksimal_tenor ?? 12),
            'paymentModel' => 'SCHEDULED_INSTALLMENT',
            'maximumProspectiveMemberApplications' => 0,
            'maximumRefinancing' => 1,
            'effectiveFrom' => '2024-01-01',
            'effectiveUntil' => null,
            'isActive' => ($jp->status ?? 'aktif') === 'aktif',
            'changedBy' => '1',
        ];
    }
}
