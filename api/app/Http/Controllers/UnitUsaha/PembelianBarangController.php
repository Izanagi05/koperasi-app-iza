<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\Barang;
use App\Models\UnitUsaha\DetailPembelianBarang;
use App\Models\UnitUsaha\PembelianBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PembelianBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $items = PembelianBarang::query()
                ->with(['detail.barang', 'pencatat'])
                ->orderBy('id_pembelian_barang', 'desc')
                ->paginate($perPage);
            return $this->success('Data pembelian barang berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pembelian barang.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();
            $this->normalizeRequest($request, $user);

            if (!$request->filled('nomor_pembelian')) {
                $request->merge([
                    'nomor_pembelian' => \App\Services\NomorUnikService::generateNomorPembelianBarang()
                ]);
            }

            $validated = $request->validate([
                'nomor_pembelian' => ['required', 'string', Rule::unique('pembelian_barang', 'nomor_pembelian')],
                'tanggal_pembelian' => ['required', 'date'],
                'nama_pemasok' => ['nullable', 'string'],
                'total_pembelian' => ['sometimes', 'numeric', 'min:0'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
            ]);

            $linesInput = $request->input('lines') ?? $request->input('detail') ?? [];
            $idAkunKasBank = $request->input('id_akun_kas_bank') ?? $request->input('cashBankAccountId');
            $idAkunKasBank = $idAkunKasBank ? (int) $idAkunKasBank : null;

            $item = DB::transaction(function () use ($validated, $linesInput, $idAkunKasBank) {
                $statusDb = $this->normalizeStatusDb($validated['status'] ?? 'selesai');
                $validated['status'] = $statusDb;

                $computedTotal = 0.0;
                $preparedLines = [];
                if (is_array($linesInput) && !empty($linesInput)) {
                    foreach ($linesInput as $line) {
                        $idBarang = (int) ($line['id_barang'] ?? $line['itemId'] ?? 0);
                        $qty = (float) ($line['kuantitas'] ?? $line['quantity'] ?? 0);
                        $price = (float) ($line['harga_satuan'] ?? $line['unitPrice'] ?? 0);
                        $subtotal = isset($line['subtotal']) ? (float) $line['subtotal'] : round($qty * $price, 2);
                        if ($idBarang > 0 && $qty > 0) {
                            $computedTotal += $subtotal;
                            $preparedLines[] = [
                                'id_barang' => $idBarang,
                                'kuantitas' => $qty,
                                'harga_satuan' => $price,
                                'subtotal' => $subtotal,
                            ];
                        }
                    }
                    if (!isset($validated['total_pembelian']) || (float) $validated['total_pembelian'] <= 0) {
                        $validated['total_pembelian'] = round($computedTotal, 2);
                    }
                }

                try {
                    $created = PembelianBarang::query()->create($validated);
                } catch (\Illuminate\Database\QueryException $e) {
                    \App\Services\NomorUnikService::syncSequence('pembelian_barang', 'id_pembelian_barang');
                    $created = PembelianBarang::query()->create($validated);
                }

                $shouldAddStock = in_array($statusDb, ['diterima', 'selesai'], true);
                foreach ($preparedLines as $pl) {
                    $pl['id_pembelian_barang'] = $created->id_pembelian_barang;
                    try {
                        DetailPembelianBarang::query()->create($pl);
                    } catch (\Illuminate\Database\QueryException $e) {
                        \App\Services\NomorUnikService::syncSequence('detail_pembelian_barang', 'id_detail_pembelian');
                        DetailPembelianBarang::query()->create($pl);
                    }

                    if ($shouldAddStock) {
                        $barang = Barang::query()->lockForUpdate()->find($pl['id_barang']);
                        if ($barang) {
                            $barang->stok_saat_ini = round((float) $barang->stok_saat_ini + (float) $pl['kuantitas'], 3);
                            $barang->save();
                        }
                    }
                }

                if ($statusDb === 'selesai' && (float) $created->total_pembelian > 0 && !$created->id_transaksi_keuangan) {
                    \App\Services\KeuanganService::recordPembelianBarang($created, $created->dicatat_oleh, $idAkunKasBank);
                }

                return $created->fresh(['detail.barang', 'pencatat']);
            });

            return $this->success('Data pembelian barang berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pembelian barang.', $e);
        }
    }

    public function show(int $id_pembelian_barang): JsonResponse
    {
        try {
            $item = PembelianBarang::query()
                ->with(['detail.barang', 'pencatat'])
                ->find($id_pembelian_barang);
            if (!$item) {
                return $this->failure('Data pembelian barang tidak ditemukan.', null, 404);
            }
            return $this->success('Data pembelian barang berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pembelian barang.', $e);
        }
    }

    public function update(Request $request, int $id_pembelian_barang): JsonResponse
    {
        try {
            $user = auth('api')->user();
            $this->normalizeRequest($request, $user);

            $item = PembelianBarang::query()->find($id_pembelian_barang);
            if (!$item) {
                return $this->failure('Data pembelian barang tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nomor_pembelian' => ['sometimes', 'string', Rule::unique('pembelian_barang', 'nomor_pembelian')->ignore($id_pembelian_barang, 'id_pembelian_barang')],
                'tanggal_pembelian' => ['sometimes', 'date'],
                'nama_pemasok' => ['nullable', 'string'],
                'total_pembelian' => ['sometimes', 'numeric', 'min:0'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
            ]);

            $idAkunKasBank = $request->input('id_akun_kas_bank') ?? $request->input('cashBankAccountId');
            $idAkunKasBank = $idAkunKasBank ? (int) $idAkunKasBank : null;

            $updated = DB::transaction(function () use ($item, $validated, $idAkunKasBank) {
                $locked = PembelianBarang::query()->with('detail')->lockForUpdate()->findOrFail($item->id_pembelian_barang);
                $oldStatusDb = strtolower((string) $locked->getRawOriginal('status'));

                if (isset($validated['status'])) {
                    $validated['status'] = $this->normalizeStatusDb($validated['status']);
                }
                $newStatusDb = $validated['status'] ?? $oldStatusDb;

                // Jika berubah dari draft menjadi diterima/selesai, tambahkan stok barang
                if ($oldStatusDb === 'draft' && in_array($newStatusDb, ['diterima', 'selesai'], true)) {
                    foreach ($locked->detail as $d) {
                        $barang = Barang::query()->lockForUpdate()->find($d->id_barang);
                        if ($barang) {
                            $barang->stok_saat_ini = round((float) $barang->stok_saat_ini + (float) $d->kuantitas, 3);
                            $barang->save();
                        }
                    }
                }

                $locked->fill($validated);
                $locked->save();

                if ($newStatusDb === 'selesai' && (float) $locked->total_pembelian > 0 && !$locked->id_transaksi_keuangan) {
                    \App\Services\KeuanganService::recordPembelianBarang($locked, $locked->dicatat_oleh, $idAkunKasBank);
                }

                return $locked->fresh(['detail.barang', 'pencatat']);
            });

            return $this->success('Data pembelian barang berhasil diperbarui.', $updated);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pembelian barang.', $e);
        }
    }

    private function normalizeRequest(Request $request, $user): void
    {
        $merge = [];
        if (!$request->filled('tanggal_pembelian') && $request->filled('date')) {
            $merge['tanggal_pembelian'] = $request->input('date');
        }
        if (!$request->filled('nama_pemasok') && $request->filled('supplierName')) {
            $merge['nama_pemasok'] = $request->input('supplierName');
        }
        if (!$request->filled('total_pembelian') && $request->filled('total')) {
            $merge['total_pembelian'] = (float) $request->input('total');
        }
        if (!$request->filled('dicatat_oleh')) {
            $merge['dicatat_oleh'] = $user ? $user->id : 1;
        }
        if (!empty($merge)) {
            $request->merge($merge);
        }
    }

    private function normalizeStatusDb(string $raw): string
    {
        return match (strtolower(trim($raw))) {
            'draft' => 'draft',
            'received', 'diterima' => 'diterima',
            'posted', 'selesai', 'dibukukan' => 'selesai',
            'cancelled', 'dibatalkan', 'batal' => 'dibatalkan',
            default => 'selesai',
        };
    }

    public function destroy(int $id_pembelian_barang): JsonResponse
    {
        try {
            $item = PembelianBarang::query()->find($id_pembelian_barang);
            if (!$item) {
                return $this->failure('Data pembelian barang tidak ditemukan.', null, 404);
            }
            return $this->failure('Pembelian barang memengaruhi persediaan dan kewajiban/kas. Hard delete dinonaktifkan; koreksi harus melalui transaksi pembalik.', ['id_pembelian_barang' => $id_pembelian_barang], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pembelian barang.', $e);
        }
    }


}
