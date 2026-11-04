<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\DetailPenjualanBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class DetailPenjualanBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = DetailPenjualanBarang::query()->orderBy('id_detail_penjualan', 'desc')->paginate($perPage);
            return $this->success('Data detail penjualan barang berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data detail penjualan barang.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_penjualan_barang' => ['required', 'integer', 'exists:penjualan_barang,id_penjualan_barang'],
                'id_barang' => ['required', 'integer', 'exists:barang,id_barang'],
                'kuantitas' => ['required', 'numeric'],
                'harga_jual_satuan' => ['required', 'numeric'],
                'biaya_perolehan_satuan' => ['required', 'numeric'],
                'subtotal_penjualan' => ['required', 'numeric'],
                'subtotal_hpp' => ['required', 'numeric'],
            ]);
            $item = DetailPenjualanBarang::query()->create($validated);
            return $this->success('Data detail penjualan barang berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data detail penjualan barang.', $e);
        }
    }

    public function show(int $id_detail_penjualan): JsonResponse
    {
        try {
            $item = DetailPenjualanBarang::query()->find($id_detail_penjualan);
            if (!$item) {
                return $this->failure('Data detail penjualan barang tidak ditemukan.', null, 404);
            }
            return $this->success('Data detail penjualan barang berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail detail penjualan barang.', $e);
        }
    }

    public function update(Request $request, int $id_detail_penjualan): JsonResponse
    {
        try {
            $item = DetailPenjualanBarang::query()->find($id_detail_penjualan);
            if (!$item) {
                return $this->failure('Data detail penjualan barang tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_penjualan_barang' => ['sometimes', 'integer', 'exists:penjualan_barang,id_penjualan_barang'],
                'id_barang' => ['sometimes', 'integer', 'exists:barang,id_barang'],
                'kuantitas' => ['sometimes', 'numeric'],
                'harga_jual_satuan' => ['sometimes', 'numeric'],
                'biaya_perolehan_satuan' => ['sometimes', 'numeric'],
                'subtotal_penjualan' => ['sometimes', 'numeric'],
                'subtotal_hpp' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data detail penjualan barang berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data detail penjualan barang.', $e);
        }
    }

    public function destroy(int $id_detail_penjualan): JsonResponse
    {
        try {
            $item = DetailPenjualanBarang::query()->find($id_detail_penjualan);
            if (!$item) {
                return $this->failure('Data detail penjualan barang tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data detail penjualan barang berhasil dihapus.', ['id_detail_penjualan' => $id_detail_penjualan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data detail penjualan barang.', $e);
        }
    }


}
