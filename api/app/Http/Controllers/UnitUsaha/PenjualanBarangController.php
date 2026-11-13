<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\PenjualanBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PenjualanBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PenjualanBarang::query()->orderBy('id_penjualan_barang', 'desc')->paginate($perPage);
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
            if (!$request->filled('nomor_penjualan')) {
                $request->merge([
                    'nomor_penjualan' => sprintf('PJ-%s-%04d', now()->format('Ymd'), mt_rand(1000, 9999))
                ]);
            }
            $validated = $request->validate([
                'nomor_penjualan' => ['required', 'string', Rule::unique('penjualan_barang', 'nomor_penjualan')],
                'tanggal_penjualan' => ['required', 'date'],
                'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota'],
                'nama_pembeli' => ['nullable', 'string'],
                'total_penjualan' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
            ]);
            $item = PenjualanBarang::query()->create($validated);

            // Integrasi otomatis penerimaan kas penjualan barang
            if ($item->total_penjualan > 0) {
                try {
                    \App\Services\KeuanganService::recordPenjualanBarang($item, $item->dicatat_oleh);
                } catch (\Throwable $e) {}
            }

            return $this->success('Data penjualan barang berhasil ditambahkan.', $item->fresh(), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data penjualan barang.', $e);
        }
    }

    public function show(int $id_penjualan_barang): JsonResponse
    {
        try {
            $item = PenjualanBarang::query()->find($id_penjualan_barang);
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
            $item = PenjualanBarang::query()->find($id_penjualan_barang);
            if (!$item) {
                return $this->failure('Data penjualan barang tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nomor_penjualan' => ['sometimes', 'string', Rule::unique('penjualan_barang', 'nomor_penjualan')->ignore($id_penjualan_barang, 'id_penjualan_barang')],
                'tanggal_penjualan' => ['sometimes', 'date'],
                'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota'],
                'nama_pembeli' => ['nullable', 'string'],
                'total_penjualan' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data penjualan barang berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data penjualan barang.', $e);
        }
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
