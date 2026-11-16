<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\Barang;
use App\Models\UnitUsaha\DetailPembelianBarang;
use App\Models\UnitUsaha\DetailPenjualanBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class BarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $query = Barang::query()->with(['kategori', 'detailPembelian']);
            if ($request->has('activeOnly') && filter_var($request->query('activeOnly'), FILTER_VALIDATE_BOOLEAN)) {
                $query->where('aktif', true);
            }
            $items = $query->orderBy('id_barang', 'desc')->paginate($perPage);
            return $this->success('Data barang berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data barang.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $this->normalizeRequest($request);
            if (!$request->filled('kode_barang')) {
                $request->merge(['kode_barang' => \App\Services\NomorUnikService::generateKodeBarang()]);
            }

            $validated = $request->validate([
                'kode_barang' => ['sometimes', 'nullable', 'string', Rule::unique('barang', 'kode_barang')],
                'nama_barang' => ['required', 'string'],
                'id_kategori_barang' => ['required', 'integer', 'exists:kategori_barang,id_kategori_barang'],
                'satuan' => ['required', 'string'],
                'harga_jual_standar' => ['nullable', 'numeric', 'min:0'],
                'stok_saat_ini' => ['sometimes', 'numeric', 'min:0'],
                'aktif' => ['sometimes', 'boolean'],
            ]);
            try {
                $item = Barang::query()->create($validated);
            } catch (\Illuminate\Database\QueryException $e) {
                \App\Services\NomorUnikService::syncSequence('barang', 'id_barang');
                $item = Barang::query()->create($validated);
            }
            return $this->success('Data barang berhasil ditambahkan.', $item->fresh(), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data barang.', $e);
        }
    }

    public function show(int $id_barang): JsonResponse
    {
        try {
            $item = Barang::query()->with(['kategori', 'detailPembelian'])->find($id_barang);
            if (!$item) {
                return $this->failure('Data barang tidak ditemukan.', null, 404);
            }
            return $this->success('Data barang berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail barang.', $e);
        }
    }

    public function update(Request $request, int $id_barang): JsonResponse
    {
        try {
            $item = Barang::query()->find($id_barang);
            if (!$item) {
                return $this->failure('Data barang tidak ditemukan.', null, 404);
            }

            $this->normalizeRequest($request);

            // Jika request adalah penyesuaian stok (adjustStock dari FE)
            if ($request->filled('quantity') && $request->filled('type') && !$request->filled('nama_barang')) {
                $qty = (float) $request->input('quantity');
                $type = strtoupper((string) $request->input('type'));
                $newStock = $type === 'OPENING_STOCK'
                    ? max(0.0, $qty)
                    : max(0.0, (float) $item->stok_saat_ini + $qty);
                $item->stok_saat_ini = $newStock;
                $item->save();
                return $this->success('Stok barang berhasil disesuaikan.', $item->fresh());
            }

            $validated = $request->validate([
                'kode_barang' => ['sometimes', 'string', Rule::unique('barang', 'kode_barang')->ignore($id_barang, 'id_barang')],
                'nama_barang' => ['sometimes', 'string'],
                'id_kategori_barang' => ['sometimes', 'integer', 'exists:kategori_barang,id_kategori_barang'],
                'satuan' => ['sometimes', 'string'],
                'harga_jual_standar' => ['nullable', 'numeric', 'min:0'],
                'stok_saat_ini' => ['sometimes', 'numeric', 'min:0'],
                'aktif' => ['sometimes', 'boolean'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data barang berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data barang.', $e);
        }
    }

    public function destroy(int $id_barang): JsonResponse
    {
        try {
            $item = Barang::query()->find($id_barang);
            if (!$item) {
                return $this->failure('Data barang tidak ditemukan.', null, 404);
            }
            if ($item->detailPembelian()->exists() || $item->detailPenjualan()->exists()) {
                return $this->failure('Barang tidak dapat dihapus karena sudah memiliki riwayat transaksi pembelian atau penjualan.', ['id_barang' => $id_barang], 422);
            }
            $item->delete();
            return $this->success('Data barang berhasil dihapus.', ['id_barang' => $id_barang]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data barang.', $e);
        }
    }

    /**
     * GET /api/stock/movements
     * Menghasilkan mutasi keluar-masuk barang dari detail_pembelian_barang dan detail_penjualan_barang.
     */
    public function movements(Request $request): JsonResponse
    {
        try {
            $itemId = $request->query('itemId');

            $purchases = DB::table('detail_pembelian_barang as dp')
                ->join('pembelian_barang as p', 'dp.id_pembelian_barang', '=', 'p.id_pembelian_barang')
                ->whereNotIn('p.status', ['draft', 'dibatalkan', 'CANCELLED'])
                ->when($itemId, fn ($q) => $q->where('dp.id_barang', (int) $itemId))
                ->select([
                    'dp.id_detail_pembelian as raw_id',
                    'dp.id_barang',
                    'p.tanggal_pembelian as tanggal',
                    'dp.kuantitas',
                    'dp.harga_satuan',
                    'dp.subtotal',
                    'p.nomor_pembelian as nomor',
                    'p.dicatat_oleh',
                    'p.nama_pemasok as keterangan',
                ])
                ->get()
                ->map(fn ($r) => [
                    'id' => 'IN-' . $r->raw_id,
                    'itemId' => (string) $r->id_barang,
                    'date' => (string) $r->tanggal,
                    'type' => 'PURCHASE_IN',
                    'quantityIn' => (float) $r->kuantitas,
                    'quantityOut' => 0,
                    'unitCost' => (float) $r->harga_satuan,
                    'value' => (float) $r->subtotal,
                    'sourceModule' => 'PEMBELIAN',
                    'sourceId' => (string) $r->nomor,
                    'createdBy' => (string) ($r->dicatat_oleh ?? '1'),
                    'notes' => 'Pembelian dari ' . ($r->keterangan ?? 'Pemasok'),
                ]);

            $sales = DB::table('detail_penjualan_barang as ds')
                ->join('penjualan_barang as s', 'ds.id_penjualan_barang', '=', 's.id_penjualan_barang')
                ->whereNotIn('s.status', ['draft', 'dibatalkan', 'CANCELLED'])
                ->when($itemId, fn ($q) => $q->where('ds.id_barang', (int) $itemId))
                ->select([
                    'ds.id_detail_penjualan as raw_id',
                    'ds.id_barang',
                    's.tanggal_penjualan as tanggal',
                    'ds.kuantitas',
                    'ds.biaya_perolehan_satuan',
                    'ds.subtotal_hpp',
                    's.nomor_penjualan as nomor',
                    's.dicatat_oleh',
                    's.nama_pembeli as keterangan',
                ])
                ->get()
                ->map(fn ($r) => [
                    'id' => 'OUT-' . $r->raw_id,
                    'itemId' => (string) $r->id_barang,
                    'date' => (string) $r->tanggal,
                    'type' => 'SALE_OUT',
                    'quantityIn' => 0,
                    'quantityOut' => (float) $r->kuantitas,
                    'unitCost' => (float) $r->biaya_perolehan_satuan,
                    'value' => (float) $r->subtotal_hpp,
                    'sourceModule' => 'PENJUALAN',
                    'sourceId' => (string) $r->nomor,
                    'createdBy' => (string) ($r->dicatat_oleh ?? '1'),
                    'notes' => 'Penjualan kepada ' . ($r->keterangan ?? 'Pembeli'),
                ]);

            $movements = $purchases->concat($sales)->sortByDesc('date')->values();

            return $this->success('Data mutasi stok barang berhasil diambil.', $movements);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil mutasi stok barang.', $e);
        }
    }

    /**
     * GET /api/stock/reports/monthly-recap
     */
    public function monthlyRecap(Request $request): JsonResponse
    {
        try {
            $month = (string) ($request->query('month') ?: now()->format('Y-m'));
            $items = Barang::query()->orderBy('id_barang')->get();

            $recap = $items->map(function (Barang $b) use ($month) {
                $qtyIn = (float) DB::table('detail_pembelian_barang as dp')
                    ->join('pembelian_barang as p', 'dp.id_pembelian_barang', '=', 'p.id_pembelian_barang')
                    ->where('dp.id_barang', $b->id_barang)
                    ->whereRaw("to_char(p.tanggal_pembelian, 'YYYY-MM') = ?", [$month])
                    ->sum('dp.kuantitas');

                $qtyOut = (float) DB::table('detail_penjualan_barang as ds')
                    ->join('penjualan_barang as s', 'ds.id_penjualan_barang', '=', 's.id_penjualan_barang')
                    ->where('ds.id_barang', $b->id_barang)
                    ->whereRaw("to_char(s.tanggal_penjualan, 'YYYY-MM') = ?", [$month])
                    ->sum('ds.kuantitas');

                $closingStock = (float) $b->stok_saat_ini;
                $openingStock = max(0.0, $closingStock - $qtyIn + $qtyOut);

                return [
                    'itemId' => (string) $b->id_barang,
                    'code' => $b->kode_barang,
                    'name' => $b->nama_barang,
                    'unit' => $b->satuan,
                    'month' => $month,
                    'openingStock' => $openingStock,
                    'quantityIn' => $qtyIn,
                    'quantityOut' => $qtyOut,
                    'closingStock' => $closingStock,
                    'averageCost' => $b->average_cost,
                    'stockValue' => round($closingStock * $b->average_cost, 2),
                ];
            })->values();

            return $this->success('Rekap bulanan persediaan berhasil diambil.', $recap);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil rekap bulanan persediaan.', $e);
        }
    }

    private function normalizeRequest(Request $request): void
    {
        $merge = [];
        if (!$request->filled('kode_barang') && $request->filled('code')) {
            $merge['kode_barang'] = $request->input('code');
        }
        if (!$request->filled('nama_barang') && $request->filled('name')) {
            $merge['nama_barang'] = $request->input('name');
        }
        if (!$request->filled('id_kategori_barang') && $request->filled('categoryId')) {
            $merge['id_kategori_barang'] = (int) $request->input('categoryId');
        }
        if (!$request->filled('satuan') && $request->filled('unit')) {
            $merge['satuan'] = $request->input('unit');
        }
        if (!$request->filled('harga_jual_standar') && $request->filled('sellingPrice')) {
            $merge['harga_jual_standar'] = (float) $request->input('sellingPrice');
        }
        if (!$request->filled('stok_saat_ini') && $request->has('currentStock')) {
            $merge['stok_saat_ini'] = (float) $request->input('currentStock');
        }
        if (!$request->has('aktif') && $request->has('isActive')) {
            $merge['aktif'] = (bool) $request->boolean('isActive');
        }
        if (!empty($merge)) {
            $request->merge($merge);
        }
    }


}
