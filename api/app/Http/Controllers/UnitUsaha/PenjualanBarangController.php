<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\UnitUsaha\Barang;
use App\Models\UnitUsaha\DetailPenjualanBarang;
use App\Models\UnitUsaha\PenjualanBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PenjualanBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $items = PenjualanBarang::query()
                ->with(['detail.barang', 'pencatat', 'anggota'])
                ->orderBy('id_penjualan_barang', 'desc')
                ->paginate($perPage);
            return $this->success('Data penjualan barang berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data penjualan barang.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();
            $this->normalizeRequest($request, $user);

            if (!$request->filled('nomor_penjualan')) {
                $request->merge([
                    'nomor_penjualan' => \App\Services\NomorUnikService::generateNomorPenjualanBarang()
                ]);
            }

            $validated = $request->validate([
                'nomor_penjualan' => ['required', 'string', Rule::unique('penjualan_barang', 'nomor_penjualan')],
                'tanggal_penjualan' => ['required', 'date'],
                'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota'],
                'nama_pembeli' => ['nullable', 'string'],
                'total_penjualan' => ['sometimes', 'numeric', 'min:0'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
            ]);

            if (!empty($validated['id_anggota']) && empty($validated['nama_pembeli'])) {
                $anggota = Anggota::find($validated['id_anggota']);
                if ($anggota) {
                    $validated['nama_pembeli'] = $anggota->nama_lengkap;
                }
            }
            if (empty($validated['nama_pembeli'])) {
                $validated['nama_pembeli'] = 'Pembeli Umum';
            }

            $linesInput = $request->input('lines') ?? $request->input('detail') ?? [];
            $idAkunKasBank = $request->input('id_akun_kas_bank') ?? $request->input('cashBankAccountId');
            $idAkunKasBank = $idAkunKasBank ? (int) $idAkunKasBank : null;

            $item = DB::transaction(function () use ($validated, $linesInput, $idAkunKasBank) {
                $statusDb = $this->normalizeStatusDb($validated['status'] ?? 'selesai');
                $validated['status'] = $statusDb;

                $computedTotal = 0.0;
                $preparedLines = [];
                $shouldDeductStock = in_array($statusDb, ['completed', 'selesai'], true);

                if (is_array($linesInput) && !empty($linesInput)) {
                    foreach ($linesInput as $line) {
                        $idBarang = (int) ($line['id_barang'] ?? $line['itemId'] ?? 0);
                        $qty = (float) ($line['kuantitas'] ?? $line['quantity'] ?? 0);
                        if ($idBarang <= 0 || $qty <= 0) {
                            continue;
                        }

                        $barang = Barang::query()->lockForUpdate()->find($idBarang);
                        if (!$barang) {
                            throw ValidationException::withMessages([
                                'lines' => ["Barang dengan ID #{$idBarang} tidak ditemukan."],
                            ]);
                        }

                        if ($shouldDeductStock && (float) $barang->stok_saat_ini < $qty) {
                            throw ValidationException::withMessages([
                                'lines' => ["Stok barang '{$barang->nama_barang}' tidak mencukupi (tersedia: {$barang->stok_saat_ini} {$barang->satuan}, diminta: {$qty} {$barang->satuan})."],
                            ]);
                        }

                        $unitPrice = isset($line['harga_jual_satuan']) || isset($line['unitPrice'])
                            ? (float) ($line['harga_jual_satuan'] ?? $line['unitPrice'])
                            : (float) $barang->harga_jual_standar;
                        $subtotal = isset($line['subtotal_penjualan']) || isset($line['subtotal'])
                            ? (float) ($line['subtotal_penjualan'] ?? $line['subtotal'])
                            : round($qty * $unitPrice, 2);

                        $costUnit = isset($line['biaya_perolehan_satuan']) || isset($line['costOfGoodsUnit'])
                            ? (float) ($line['biaya_perolehan_satuan'] ?? $line['costOfGoodsUnit'])
                            : (float) $barang->average_cost;
                        $subtotalHpp = round($qty * $costUnit, 2);

                        $computedTotal += $subtotal;
                        $preparedLines[] = [
                            'barang' => $barang,
                            'row' => [
                                'id_barang' => $idBarang,
                                'kuantitas' => $qty,
                                'harga_jual_satuan' => $unitPrice,
                                'biaya_perolehan_satuan' => $costUnit,
                                'subtotal_penjualan' => $subtotal,
                                'subtotal_hpp' => $subtotalHpp,
                            ],
                        ];
                    }

                    if (!isset($validated['total_penjualan']) || (float) $validated['total_penjualan'] <= 0) {
                        $validated['total_penjualan'] = round($computedTotal, 2);
                    }
                }

                try {
                    $created = PenjualanBarang::query()->create($validated);
                } catch (\Illuminate\Database\QueryException $e) {
                    \App\Services\NomorUnikService::syncSequence('penjualan_barang', 'id_penjualan_barang');
                    $created = PenjualanBarang::query()->create($validated);
                }

                foreach ($preparedLines as $entry) {
                    $row = $entry['row'];
                    $row['id_penjualan_barang'] = $created->id_penjualan_barang;
                    try {
                        DetailPenjualanBarang::query()->create($row);
                    } catch (\Illuminate\Database\QueryException $e) {
                        \App\Services\NomorUnikService::syncSequence('detail_penjualan_barang', 'id_detail_penjualan');
                        DetailPenjualanBarang::query()->create($row);
                    }

                    if ($shouldDeductStock) {
                        /** @var Barang $b */
                        $b = $entry['barang'];
                        $b->stok_saat_ini = max(0.0, round((float) $b->stok_saat_ini - (float) $row['kuantitas'], 3));
                        $b->save();
                    }
                }

                if ($statusDb === 'selesai' && (float) $created->total_penjualan > 0 && !$created->id_transaksi_keuangan) {
                    \App\Services\KeuanganService::recordPenjualanBarang($created, $created->dicatat_oleh, $idAkunKasBank);
                }

                return $created->fresh(['detail.barang', 'pencatat', 'anggota']);
            });

            return $this->success('Data penjualan barang berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data penjualan barang.', $e);
        }
    }

    public function show(int $id_penjualan_barang): JsonResponse
    {
        try {
            $item = PenjualanBarang::query()
                ->with(['detail.barang', 'pencatat', 'anggota'])
                ->find($id_penjualan_barang);
            if (!$item) {
                return $this->failure('Data penjualan barang tidak ditemukan.', null, 404);
            }
            return $this->success('Data penjualan barang berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail penjualan barang.', $e);
        }
    }

    public function update(Request $request, int $id_penjualan_barang): JsonResponse
    {
        try {
            $user = auth('api')->user();
            $this->normalizeRequest($request, $user);

            $item = PenjualanBarang::query()->find($id_penjualan_barang);
            if (!$item) {
                return $this->failure('Data penjualan barang tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nomor_penjualan' => ['sometimes', 'string', Rule::unique('penjualan_barang', 'nomor_penjualan')->ignore($id_penjualan_barang, 'id_penjualan_barang')],
                'tanggal_penjualan' => ['sometimes', 'date'],
                'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota'],
                'nama_pembeli' => ['nullable', 'string'],
                'total_penjualan' => ['sometimes', 'numeric', 'min:0'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
            ]);

            $idAkunKasBank = $request->input('id_akun_kas_bank') ?? $request->input('cashBankAccountId');
            $idAkunKasBank = $idAkunKasBank ? (int) $idAkunKasBank : null;

            $updated = DB::transaction(function () use ($item, $validated, $idAkunKasBank) {
                $locked = PenjualanBarang::query()->with('detail')->lockForUpdate()->findOrFail($item->id_penjualan_barang);
                $oldStatusDb = strtolower((string) $locked->getRawOriginal('status'));

                if (isset($validated['status'])) {
                    $validated['status'] = $this->normalizeStatusDb($validated['status']);
                }
                $newStatusDb = $validated['status'] ?? $oldStatusDb;

                // Jika berubah dari draft menjadi completed/selesai, kurangi stok barang
                if ($oldStatusDb === 'draft' && in_array($newStatusDb, ['completed', 'selesai'], true)) {
                    foreach ($locked->detail as $d) {
                        $barang = Barang::query()->lockForUpdate()->find($d->id_barang);
                        if ($barang) {
                            if ((float) $barang->stok_saat_ini < (float) $d->kuantitas) {
                                throw ValidationException::withMessages([
                                    'status' => ["Stok barang '{$barang->nama_barang}' tidak mencukupi untuk menyelesaikan penjualan."],
                                ]);
                            }
                            $barang->stok_saat_ini = max(0.0, round((float) $barang->stok_saat_ini - (float) $d->kuantitas, 3));
                            $barang->save();
                        }
                    }
                }

                $locked->fill($validated);
                $locked->save();

                if ($newStatusDb === 'selesai' && (float) $locked->total_penjualan > 0 && !$locked->id_transaksi_keuangan) {
                    \App\Services\KeuanganService::recordPenjualanBarang($locked, $locked->dicatat_oleh, $idAkunKasBank);
                }

                return $locked->fresh(['detail.barang', 'pencatat', 'anggota']);
            });

            return $this->success('Data penjualan barang berhasil diperbarui.', $updated);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data penjualan barang.', $e);
        }
    }

    private function normalizeRequest(Request $request, $user): void
    {
        $merge = [];
        if (!$request->filled('tanggal_penjualan') && $request->filled('date')) {
            $merge['tanggal_penjualan'] = $request->input('date');
        }
        if (!$request->filled('id_anggota') && $request->filled('memberId')) {
            $merge['id_anggota'] = (int) $request->input('memberId');
        }
        if (!$request->filled('nama_pembeli') && $request->filled('buyerName')) {
            $merge['nama_pembeli'] = $request->input('buyerName');
        }
        if (!$request->filled('total_penjualan') && $request->filled('total')) {
            $merge['total_penjualan'] = (float) $request->input('total');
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
            'completed' => 'completed',
            'posted', 'selesai', 'dibukukan' => 'selesai',
            'cancelled', 'dibatalkan', 'batal' => 'dibatalkan',
            default => 'selesai',
        };
    }

    public function destroy(int $id_penjualan_barang): JsonResponse
    {
        try {
            $item = PenjualanBarang::query()->find($id_penjualan_barang);
            if (!$item) {
                return $this->failure('Data penjualan barang tidak ditemukan.', null, 404);
            }
            return $this->failure('Penjualan barang memengaruhi pendapatan, HPP, stok, dan kas/piutang. Hard delete dinonaktifkan; koreksi harus melalui transaksi pembalik.', ['id_penjualan_barang' => $id_penjualan_barang], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data penjualan barang.', $e);
        }
    }


}
