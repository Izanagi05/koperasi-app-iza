<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\DetailPembayaranPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class DetailPembayaranPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $query = DetailPembayaranPinjaman::query();
            if ($request->filled('id_pembayaran_pinjaman')) {
                $query->where('id_pembayaran_pinjaman', (int) $request->query('id_pembayaran_pinjaman'));
            }
            $items = $query->orderBy('id_detail_pembayaran', 'desc')->paginate($perPage);
            return $this->success('Data detail pembayaran pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data detail pembayaran pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_pembayaran_pinjaman' => ['required', 'integer', 'exists:pembayaran_pinjaman,id_pembayaran_pinjaman'],
                'jenis_komponen' => ['required', 'string'],
                'nominal' => ['required', 'numeric'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item = DetailPembayaranPinjaman::query()->create($validated);
            return $this->success('Data detail pembayaran pinjaman berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data detail pembayaran pinjaman.', $e);
        }
    }

    public function show(int $id_detail_pembayaran): JsonResponse
    {
        try {
            $item = DetailPembayaranPinjaman::query()->find($id_detail_pembayaran);
            if (!$item) {
                return $this->failure('Data detail pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data detail pembayaran pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail detail pembayaran pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_detail_pembayaran): JsonResponse
    {
        try {
            $item = DetailPembayaranPinjaman::query()->find($id_detail_pembayaran);
            if (!$item) {
                return $this->failure('Data detail pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_pembayaran_pinjaman' => ['sometimes', 'integer', 'exists:pembayaran_pinjaman,id_pembayaran_pinjaman'],
                'jenis_komponen' => ['sometimes', 'string'],
                'nominal' => ['sometimes', 'numeric'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data detail pembayaran pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data detail pembayaran pinjaman.', $e);
        }
    }

    public function destroy(int $id_detail_pembayaran): JsonResponse
    {
        try {
            $item = DetailPembayaranPinjaman::query()->find($id_detail_pembayaran);
            if (!$item) {
                return $this->failure('Data detail pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            return $this->failure('Detail pembayaran pinjaman adalah catatan historis keuangan dan tidak boleh dihapus.', ['id_detail_pembayaran' => $id_detail_pembayaran], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data detail pembayaran pinjaman.', $e);
        }
    }


}
