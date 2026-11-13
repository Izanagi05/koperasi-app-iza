<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\PembelianBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PembelianBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PembelianBarang::query()->orderBy('id_pembelian_barang', 'desc')->paginate($perPage);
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
            if (!$request->filled('nomor_pembelian')) {
                $request->merge([
                    'nomor_pembelian' => sprintf('PB-%s-%04d', now()->format('Ymd'), mt_rand(1000, 9999))
                ]);
            }
            $validated = $request->validate([
                'nomor_pembelian' => ['required', 'string', Rule::unique('pembelian_barang', 'nomor_pembelian')],
                'tanggal_pembelian' => ['required', 'date'],
                'nama_pemasok' => ['nullable', 'string'],
                'total_pembelian' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
            ]);
            $item = PembelianBarang::query()->create($validated);

            // Integrasi otomatis pengeluaran kas pembelian barang
            if ($item->total_pembelian > 0) {
                try {
                    \App\Services\KeuanganService::recordPembelianBarang($item, $item->dicatat_oleh);
                } catch (\Throwable $e) {}
            }

            return $this->success('Data pembelian barang berhasil ditambahkan.', $item->fresh(), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pembelian barang.', $e);
        }
    }

    public function show(int $id_pembelian_barang): JsonResponse
    {
        try {
            $item = PembelianBarang::query()->find($id_pembelian_barang);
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
            $item = PembelianBarang::query()->find($id_pembelian_barang);
            if (!$item) {
                return $this->failure('Data pembelian barang tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nomor_pembelian' => ['sometimes', 'string', Rule::unique('pembelian_barang', 'nomor_pembelian')->ignore($id_pembelian_barang, 'id_pembelian_barang')],
                'tanggal_pembelian' => ['sometimes', 'date'],
                'nama_pemasok' => ['nullable', 'string'],
                'total_pembelian' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data pembelian barang berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pembelian barang.', $e);
        }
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
