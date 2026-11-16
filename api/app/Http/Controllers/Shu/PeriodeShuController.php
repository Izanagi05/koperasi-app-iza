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
            $perPage = min(max((int) $request->query('per_page', 50), 1), 100);
            $query = PeriodeShu::query()->orderBy('tahun_buku', 'desc')->orderBy('id_periode_shu', 'desc');
            if ($request->filled('tahun')) {
                $query->where('tahun_buku', (int) $request->query('tahun'));
            }
            $items = $query->paginate($perPage);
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
            $user = $request->user('api');
            if ($request->filled('accountingPeriodId') && !$request->filled('tahun_buku')) {
                $accPeriodId = $request->input('accountingPeriodId');
                $accPeriod = \Illuminate\Support\Facades\DB::table('periode_akuntansi')
                    ->where('id', is_numeric($accPeriodId) ? (int) $accPeriodId : -1)
                    ->first();
                $tahun = $accPeriod
                    ? (int) substr((string) $accPeriod->tanggal_mulai, 0, 4)
                    : (int) date('Y');

                $existing = PeriodeShu::where('tahun_buku', $tahun)->first();
                if ($existing) {
                    return $this->success('Periode SHU tahun buku ' . $tahun . ' sudah tersedia.', $existing);
                }

                $skema = \App\Models\Shu\SkemaShu::where('tahun_buku', $tahun)->first()
                    ?? \App\Models\Shu\SkemaShu::orderByDesc('tahun_buku')->first();

                $request->merge([
                    'tahun_buku' => $tahun,
                    'tanggal_mulai' => $accPeriod ? $accPeriod->tanggal_mulai : "{$tahun}-01-01",
                    'tanggal_selesai' => $accPeriod ? $accPeriod->tanggal_selesai : "{$tahun}-12-31",
                    'id_skema_shu' => $skema ? $skema->id_skema_shu : 1,
                    'status' => 'terbuka',
                    'dihitung_oleh' => $user ? $user->id : 1,
                ]);
            }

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
                'status' => ['sometimes', Rule::in(['terbuka', 'persiapan', 'dihitung', 'diperiksa', 'disetujui', 'ditutup', 'selesai', 'dibatalkan'])],
                'tanggal_rapat' => ['nullable', 'date'],
                'nomor_keputusan' => ['nullable', 'string'],
                'dihitung_oleh' => ['required', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            try {
                $item = PeriodeShu::query()->create($validated);
            } catch (\Illuminate\Database\QueryException $e) {
                \App\Services\NomorUnikService::syncSequence('periode_shu', 'id_periode_shu');
                $item = PeriodeShu::query()->create($validated);
            }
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
            if ($request->filled('number') && !$request->filled('nomor_keputusan')) {
                $request->merge([
                    'nomor_keputusan' => $request->input('number'),
                    'tanggal_rapat' => $request->input('date') ?? now()->toDateString(),
                    'status' => 'ditutup',
                ]);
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
                'status' => ['sometimes', Rule::in(['terbuka', 'persiapan', 'dihitung', 'diperiksa', 'disetujui', 'ditutup', 'selesai', 'dibatalkan'])],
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
