<?php

namespace App\Http\Controllers\UnitUsaha;

use App\Http\Controllers\Controller;
use App\Models\UnitUsaha\KategoriBarang;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class KategoriBarangController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = KategoriBarang::query()->orderBy('id_kategori_barang', 'desc')->paginate($perPage);
            return $this->success('Data kategori barang berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data kategori barang.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            if (!$request->filled('nama') && $request->filled('name')) {
                $request->merge(['nama' => $request->input('name')]);
            }
            $validated = $request->validate([
                'nama' => ['required', 'string', Rule::unique('kategori_barang', 'nama')],
            ]);
            try {
                $item = KategoriBarang::query()->create($validated);
            } catch (\Illuminate\Database\QueryException $e) {
                \App\Services\NomorUnikService::syncSequence('kategori_barang', 'id_kategori_barang');
                $item = KategoriBarang::query()->create($validated);
            }
            return $this->success('Data kategori barang berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data kategori barang.', $e);
        }
    }

    public function show(int $id_kategori_barang): JsonResponse
    {
        try {
            $item = KategoriBarang::query()->find($id_kategori_barang);
            if (!$item) {
                return $this->failure('Data kategori barang tidak ditemukan.', null, 404);
            }
            return $this->success('Data kategori barang berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail kategori barang.', $e);
        }
    }

    public function update(Request $request, int $id_kategori_barang): JsonResponse
    {
        try {
            $item = KategoriBarang::query()->find($id_kategori_barang);
            if (!$item) {
                return $this->failure('Data kategori barang tidak ditemukan.', null, 404);
            }
            if (!$request->filled('nama') && $request->filled('name')) {
                $request->merge(['nama' => $request->input('name')]);
            }
            $validated = $request->validate([
                'nama' => ['sometimes', 'string', Rule::unique('kategori_barang', 'nama')->ignore($id_kategori_barang, 'id_kategori_barang')],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data kategori barang berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data kategori barang.', $e);
        }
    }

    public function destroy(int $id_kategori_barang): JsonResponse
    {
        try {
            $item = KategoriBarang::query()->find($id_kategori_barang);
            if (!$item) {
                return $this->failure('Data kategori barang tidak ditemukan.', null, 404);
            }
            if ($item->barang()->exists()) {
                return $this->failure('Kategori barang ini tidak dapat dihapus karena masih memiliki barang terkait.', ['id_kategori_barang' => $id_kategori_barang], 422);
            }
            $item->delete();
            return $this->success('Data kategori barang berhasil dihapus.', ['id_kategori_barang' => $id_kategori_barang]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data kategori barang.', $e);
        }
    }


}
