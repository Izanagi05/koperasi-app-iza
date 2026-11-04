<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\DetailPembelianBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class DetailPembelianBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = DetailPembelianBarang::query()->orderBy('id_detail_pembelian', 'desc')->paginate($perPage);
            return $this->success('Data detail pembelian barang berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data detail pembelian barang.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_pembelian_barang' => ['required', 'integer', 'exists:pembelian_barang,id_pembelian_barang'],
                'id_barang' => ['required', 'integer', 'exists:barang,id_barang'],
                'kuantitas' => ['required', 'numeric'],
                'harga_satuan' => ['required', 'numeric'],
                'subtotal' => ['required', 'numeric'],
            ]);
            $item = DetailPembelianBarang::query()->create($validated);
            return $this->success('Data detail pembelian barang berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data detail pembelian barang.', $e);
        }
    }

    public function show(int $id_detail_pembelian): JsonResponse
    {
        try {
            $item = DetailPembelianBarang::query()->find($id_detail_pembelian);
            if (!$item) {
                return $this->failure('Data detail pembelian barang tidak ditemukan.', null, 404);
            }
            return $this->success('Data detail pembelian barang berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail detail pembelian barang.', $e);
        }
    }

    public function update(Request $request, int $id_detail_pembelian): JsonResponse
    {
        try {
            $item = DetailPembelianBarang::query()->find($id_detail_pembelian);
            if (!$item) {
                return $this->failure('Data detail pembelian barang tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_pembelian_barang' => ['sometimes', 'integer', 'exists:pembelian_barang,id_pembelian_barang'],
                'id_barang' => ['sometimes', 'integer', 'exists:barang,id_barang'],
                'kuantitas' => ['sometimes', 'numeric'],
                'harga_satuan' => ['sometimes', 'numeric'],
                'subtotal' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data detail pembelian barang berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data detail pembelian barang.', $e);
        }
    }

    public function destroy(int $id_detail_pembelian): JsonResponse
    {
        try {
            $item = DetailPembelianBarang::query()->find($id_detail_pembelian);
            if (!$item) {
                return $this->failure('Data detail pembelian barang tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data detail pembelian barang berhasil dihapus.', ['id_detail_pembelian' => $id_detail_pembelian]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data detail pembelian barang.', $e);
        }
    }


}
