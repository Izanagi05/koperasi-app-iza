<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\Barang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class BarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = Barang::query()->orderBy('id_barang', 'desc')->paginate($perPage);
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
            if (!$request->filled('kode_barang')) {
                $request->merge(['kode_barang' => \App\Services\NomorUnikService::generateKodeBarang()]);
            }

            $validated = $request->validate([
                'kode_barang' => ['sometimes', 'nullable', 'string', Rule::unique('barang', 'kode_barang')],
                'nama_barang' => ['required', 'string'],
                'id_kategori_barang' => ['required', 'integer', 'exists:kategori_barang,id_kategori_barang'],
                'satuan' => ['required', 'string'],
                'harga_jual_standar' => ['nullable', 'numeric'],
                'stok_saat_ini' => ['sometimes', 'numeric'],
                'aktif' => ['sometimes', 'boolean'],
            ]);
            $item = Barang::query()->create($validated);
            return $this->success('Data barang berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data barang.', $e);
        }
    }

    public function show(int $id_barang): JsonResponse
    {
        try {
            $item = Barang::query()->find($id_barang);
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
            $validated = $request->validate([
                'kode_barang' => ['sometimes', 'string', Rule::unique('barang', 'kode_barang')->ignore($id_barang, 'id_barang')],
                'nama_barang' => ['sometimes', 'string'],
                'id_kategori_barang' => ['sometimes', 'integer', 'exists:kategori_barang,id_kategori_barang'],
                'satuan' => ['sometimes', 'string'],
                'harga_jual_standar' => ['nullable', 'numeric'],
                'stok_saat_ini' => ['sometimes', 'numeric'],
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
            $item->delete();
            return $this->success('Data barang berhasil dihapus.', ['id_barang' => $id_barang]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data barang.', $e);
        }
    }


}
