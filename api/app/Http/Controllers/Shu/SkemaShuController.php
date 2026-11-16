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
            $perPage = min(max((int) $request->query('per_page', 50), 1), 100);
            $query = SkemaShu::query()->orderBy('tahun_buku', 'desc')->orderBy('id_skema_shu', 'desc');
            if ($request->filled('tahun')) {
                $query->where('tahun_buku', (int) $request->query('tahun'));
            }
            $items = $query->paginate($perPage);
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
            $user = $request->user('api');
            $this->normalizeRequest($request, $user);

            $validated = $request->validate([
                'nama_skema' => ['required', 'string'],
                'tahun_buku' => ['required', 'integer', 'min:0'],
                'versi' => ['sometimes', 'integer', 'min:0'],
                'status' => ['sometimes', Rule::in(['draft', 'aktif', 'disetujui', 'non-aktif'])],
                'dibuat_oleh' => ['required', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            try {
                $item = SkemaShu::query()->create($validated);
            } catch (\Illuminate\Database\QueryException $e) {
                \App\Services\NomorUnikService::syncSequence('skema_shu', 'id_skema_shu');
                $item = SkemaShu::query()->create($validated);
            }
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
            $item = SkemaShu::query()->with('komponen')->find($id_skema_shu);
            if (!$item) {
                return $this->failure('Data skema shu tidak ditemukan.', null, 404);
            }
            $topLevelTotal = (float) $item->komponen->whereNull('id_komponen_induk')->sum('persentase');
            $parentTotals = [];
            foreach ($item->komponen->whereNull('id_komponen_induk') as $parent) {
                $children = $item->komponen->where('id_komponen_induk', $parent->id_komponen);
                if ($children->isNotEmpty()) {
                    $parentTotals[(string) $parent->id_komponen] = (float) $children->sum('persentase');
                }
            }
            $errors = [];
            if (abs($topLevelTotal - 100.0) > 0.01) {
                $errors[] = "Total persentase komponen utama harus 100% (saat ini {$topLevelTotal}%).";
            }
            foreach ($parentTotals as $pid => $ptotal) {
                if (abs($ptotal - 100.0) > 0.01) {
                    $errors[] = "Total sub-komponen untuk induk #{$pid} harus 100% (saat ini {$ptotal}%).";
                }
            }

            $payload = array_merge($item->toArray(), [
                'valid' => empty($errors),
                'errors' => $errors,
                'topLevelTotal' => $topLevelTotal,
                'parentTotals' => $parentTotals,
            ]);

            return $this->success('Data skema shu berhasil diambil.', $payload);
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
            $user = $request->user('api');
            $this->normalizeRequest($request, $user);

            $validated = $request->validate([
                'nama_skema' => ['sometimes', 'string'],
                'tahun_buku' => ['sometimes', 'integer', 'min:0'],
                'versi' => ['sometimes', 'integer', 'min:0'],
                'status' => ['sometimes', Rule::in(['draft', 'aktif', 'disetujui', 'non-aktif'])],
                'dibuat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'disetujui_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'disetujui_pada' => ['nullable', 'date'],
            ]);
            if (isset($validated['status']) && $validated['status'] === 'disetujui' && !$item->disetujui_pada) {
                $validated['disetujui_oleh'] = $user ? $user->id : 4;
                $validated['disetujui_pada'] = now();
            }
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
            if ($item->periode()->exists()) {
                return $this->failure('Skema SHU tidak dapat dihapus karena sudah digunakan pada periode perhitungan SHU.', ['id_skema_shu' => $id_skema_shu], 422);
            }
            $item->delete();
            return $this->success('Data skema shu berhasil dihapus.', ['id_skema_shu' => $id_skema_shu]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data skema shu.', $e);
        }
    }

    /**
     * GET /api/reports/shu/distribution-rules?year=YYYY
     */
    public function distributionRulesReport(Request $request): JsonResponse
    {
        try {
            $year = (int) ($request->query('year') ?: date('Y'));
            $skema = SkemaShu::with('komponen')->where('tahun_buku', $year)->first()
                ?? SkemaShu::with('komponen')->orderByDesc('tahun_buku')->first();
            if (!$skema) {
                return $this->success('Aturan distribusi SHU berhasil diambil.', []);
            }

            $rows = $skema->komponen->sortBy('urutan')->map(fn ($k) => [
                'id' => (string) $k->id_komponen,
                'code' => $k->kode_komponen,
                'name' => $k->nama_komponen,
                'percentage' => (float) $k->persentase,
                'recipientType' => $k->recipient_type,
                'distributionMethod' => $k->distribution_method,
            ])->values();

            return $this->success('Aturan distribusi SHU berhasil diambil.', $rows);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil aturan distribusi SHU.', $e);
        }
    }

    private function normalizeRequest(Request $request, $user): void
    {
        $merge = [];
        if (!$request->filled('nama_skema') && $request->filled('name')) {
            $merge['nama_skema'] = $request->input('name');
        }
        if (!$request->filled('tahun_buku') && $request->filled('fiscalYear')) {
            $merge['tahun_buku'] = (int) $request->input('fiscalYear');
        }
        if ($request->filled('status')) {
            $raw = strtolower(trim((string) $request->input('status')));
            $merge['status'] = match ($raw) {
                'approved', 'disetujui', 'aktif' => 'disetujui',
                'inactive', 'non-aktif' => 'non-aktif',
                default => 'draft',
            };
        }
        if (!$request->filled('dibuat_oleh')) {
            $merge['dibuat_oleh'] = $user ? $user->id : 1;
        }
        if (!empty($merge)) {
            $request->merge($merge);
        }
    }


}
