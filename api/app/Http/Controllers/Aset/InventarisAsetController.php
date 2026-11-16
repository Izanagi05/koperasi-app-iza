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
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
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
            if (!$request->filled('kode_aset')) {
                $year = $request->filled('tanggal_perolehan') ? (int) substr((string) $request->tanggal_perolehan, 0, 4) : null;
                $request->merge(['kode_aset' => \App\Services\NomorUnikService::generateKodeAset($year)]);
            }

            $validated = $request->validate([
                'kode_aset' => ['sometimes', 'nullable', 'string', Rule::unique('inventaris_aset', 'kode_aset')],
                'nama_aset' => ['required', 'string'],
                'tanggal_perolehan' => ['required', 'date'],
                'jumlah_unit' => ['sometimes', 'integer', 'min:0'],
                'harga_satuan' => ['required', 'numeric'],
                'nilai_perolehan' => ['required', 'numeric'],
                'umur_manfaat_tahun' => ['required', 'integer', 'min:0'],
                'akumulasi_penyusutan_awal' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
            ]);
            $item = InventarisAset::query()->create($validated);
            return $this->success('Data inventaris aset berhasil ditambahkan.', $item, 201);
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
            $validated = $request->validate([
                'kode_aset' => ['sometimes', 'string', Rule::unique('inventaris_aset', 'kode_aset')->ignore($id_aset, 'id_aset')],
                'nama_aset' => ['sometimes', 'string'],
                'tanggal_perolehan' => ['sometimes', 'date'],
                'jumlah_unit' => ['sometimes', 'integer', 'min:0'],
                'harga_satuan' => ['sometimes', 'numeric'],
                'nilai_perolehan' => ['sometimes', 'numeric'],
                'umur_manfaat_tahun' => ['sometimes', 'integer', 'min:0'],
                'akumulasi_penyusutan_awal' => ['sometimes', 'numeric'],
                'status' => ['sometimes', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data inventaris aset berhasil diperbarui.', $item->fresh());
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
            $item->delete();
            return $this->success('Data inventaris aset berhasil dihapus.', ['id_aset' => $id_aset]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data inventaris aset.', $e);
        }
    }


}
