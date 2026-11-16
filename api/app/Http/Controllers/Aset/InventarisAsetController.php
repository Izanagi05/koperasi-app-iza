<?php

namespace App\Http\Controllers\Aset;

use App\Http\Controllers\Controller;
use App\Models\Aset\InventarisAset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class InventarisAsetController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 100), 1), 200);
            $items = InventarisAset::query()->orderBy('id_aset', 'desc')->with('penyusutan')->paginate($perPage);
            return $this->success('Data inventaris aset berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data inventaris aset.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $this->normalizeRequest($request);
            if (!$request->filled('kode_aset')) {
                $year = $request->filled('tanggal_perolehan') ? (int) substr((string) $request->tanggal_perolehan, 0, 4) : null;
                $request->merge(['kode_aset' => \App\Services\NomorUnikService::generateKodeAset($year)]);
            }

            $validated = $request->validate([
                'kode_aset' => ['sometimes', 'nullable', 'string', Rule::unique('inventaris_aset', 'kode_aset')],
                'nama_aset' => ['required', 'string'],
                'tanggal_perolehan' => ['required', 'date'],
                'jumlah_unit' => ['sometimes', 'integer', 'min:0'],
                'harga_satuan' => ['required', 'numeric', 'min:0'],
                'nilai_perolehan' => ['required', 'numeric', 'min:0'],
                'umur_manfaat_tahun' => ['required', 'integer', 'min:1'],
                'akumulasi_penyusutan_awal' => ['sometimes', 'numeric', 'min:0'],
                'status' => ['sometimes', 'string'],
            ]);
            try {
                $item = InventarisAset::query()->create($validated);
            } catch (\Illuminate\Database\QueryException $e) {
                \App\Services\NomorUnikService::syncSequence('inventaris_aset', 'id_aset');
                $item = InventarisAset::query()->create($validated);
            }
            return $this->success('Data inventaris aset berhasil ditambahkan.', $item->fresh('penyusutan'), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data inventaris aset.', $e);
        }
    }

    public function show(int $id_aset): JsonResponse
    {
        try {
            $item = InventarisAset::query()->with('penyusutan')->find($id_aset);
            if (!$item) {
                return $this->failure('Data inventaris aset tidak ditemukan.', null, 404);
            }
            return $this->success('Data inventaris aset berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail inventaris aset.', $e);
        }
    }

    public function update(Request $request, int $id_aset): JsonResponse
    {
        try {
            $item = InventarisAset::query()->find($id_aset);
            if (!$item) {
                return $this->failure('Data inventaris aset tidak ditemukan.', null, 404);
            }
            $this->normalizeRequest($request);

            $validated = $request->validate([
                'kode_aset' => ['sometimes', 'string', Rule::unique('inventaris_aset', 'kode_aset')->ignore($id_aset, 'id_aset')],
                'nama_aset' => ['sometimes', 'string'],
                'tanggal_perolehan' => ['sometimes', 'date'],
                'jumlah_unit' => ['sometimes', 'integer', 'min:0'],
                'harga_satuan' => ['sometimes', 'numeric', 'min:0'],
                'nilai_perolehan' => ['sometimes', 'numeric', 'min:0'],
                'umur_manfaat_tahun' => ['sometimes', 'integer', 'min:1'],
                'akumulasi_penyusutan_awal' => ['sometimes', 'numeric', 'min:0'],
                'status' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data inventaris aset berhasil diperbarui.', $item->fresh('penyusutan'));
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data inventaris aset.', $e);
        }
    }

    public function destroy(int $id_aset): JsonResponse
    {
        try {
            $item = InventarisAset::query()->find($id_aset);
            if (!$item) {
                return $this->failure('Data inventaris aset tidak ditemukan.', null, 404);
            }
            if ($item->penyusutan()->exists()) {
                return $this->failure('Aset tidak dapat dihapus karena sudah memiliki riwayat penyusutan tahunan.', ['id_aset' => $id_aset], 422);
            }
            $item->delete();
            return $this->success('Data inventaris aset berhasil dihapus.', ['id_aset' => $id_aset]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data inventaris aset.', $e);
        }
    }

    /**
     * GET /api/reports/inventory-register
     */
    public function registerReport(Request $request): JsonResponse
    {
        try {
            $assets = InventarisAset::query()->with('penyusutan')->orderBy('id_aset')->get();
            $report = $assets->map(function (InventarisAset $a) {
                $latestDep = $a->penyusutan->sortByDesc('tahun_buku')->first();
                $accumDep = $latestDep ? (float) $latestDep->akumulasi_akhir : (float) $a->akumulasi_penyusutan_awal;
                $bookValue = $latestDep ? (float) $latestDep->nilai_buku_akhir : max(0.0, (float) $a->nilai_perolehan - $accumDep);

                return [
                    'assetId' => (string) $a->id_aset,
                    'code' => $a->kode_aset,
                    'name' => $a->nama_aset,
                    'purchaseDate' => $a->purchase_date,
                    'quantity' => (int) $a->jumlah_unit,
                    'acquisitionCost' => (float) $a->nilai_perolehan,
                    'usefulLifeMonths' => $a->useful_life_months,
                    'accumulatedDepreciation' => $accumDep,
                    'bookValue' => $bookValue,
                    'status' => $a->status,
                ];
            })->values();

            return $this->success('Daftar inventaris aset berhasil diambil.', $report);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil laporan daftar inventaris.', $e);
        }
    }

    private function normalizeRequest(Request $request): void
    {
        $merge = [];
        if (!$request->filled('kode_aset') && $request->filled('code')) {
            $merge['kode_aset'] = $request->input('code');
        }
        if (!$request->filled('nama_aset') && $request->filled('name')) {
            $merge['nama_aset'] = $request->input('name');
        }
        if (!$request->filled('tanggal_perolehan') && ($request->filled('purchaseDate') || $request->filled('tanggal_pembelian'))) {
            $merge['tanggal_perolehan'] = $request->input('purchaseDate') ?? $request->input('tanggal_pembelian');
        }
        if (!$request->filled('jumlah_unit') && ($request->filled('quantity') || $request->filled('jumlah'))) {
            $merge['jumlah_unit'] = (int) ($request->input('quantity') ?? $request->input('jumlah'));
        }
        if (!$request->filled('harga_satuan') && $request->filled('unitPrice')) {
            $merge['harga_satuan'] = (float) $request->input('unitPrice');
        }
        if (!$request->filled('nilai_perolehan') && $request->filled('acquisitionCost')) {
            $merge['nilai_perolehan'] = (float) $request->input('acquisitionCost');
        }
        if (!$request->filled('umur_manfaat_tahun') && ($request->filled('usefulLifeMonths') || $request->filled('masa_manfaat_bulan'))) {
            $months = (int) ($request->input('usefulLifeMonths') ?? $request->input('masa_manfaat_bulan') ?? 12);
            $merge['umur_manfaat_tahun'] = max(1, (int) round($months / 12));
        }
        if (!$request->has('akumulasi_penyusutan_awal') && $request->has('openingAccumulatedDepreciation')) {
            $merge['akumulasi_penyusutan_awal'] = (float) $request->input('openingAccumulatedDepreciation');
        }
        if ($request->filled('status')) {
            $rawStatus = strtolower(trim((string) $request->input('status')));
            $merge['status'] = match ($rawStatus) {
                'active', 'aktif' => 'aktif',
                'sold', 'dijual' => 'dijual',
                'damaged', 'rusak' => 'rusak',
                'written_off', 'dihapusbukukan' => 'dihapusbukukan',
                default => $rawStatus,
            };
        }
        if (!empty($merge)) {
            $request->merge($merge);
        }
    }


}
