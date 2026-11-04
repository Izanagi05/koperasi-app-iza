<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Controller;
use App\Models\Keuangan\KategoriTransaksiKeuangan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class KategoriTransaksiKeuanganController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = KategoriTransaksiKeuangan::query()->orderBy('id_kategori_transaksi', 'desc')->paginate($perPage);
            return $this->success('Data kategori transaksi keuangan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data kategori transaksi keuangan.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kode' => ['required', 'string', Rule::unique('kategori_transaksi_keuangan', 'kode')],
                'nama' => ['required', 'string'],
                'arah_transaksi' => ['required', 'string'],
                'kelompok_laporan' => ['required', 'string'],
                'pos_laporan' => ['nullable', 'string'],
                'perlu_verifikasi' => ['sometimes', 'boolean'],
                'status_aktif' => ['sometimes', 'boolean'],
                'deskripsi' => ['nullable', 'string'],
            ]);
            $item = KategoriTransaksiKeuangan::query()->create($validated);
            return $this->success('Data kategori transaksi keuangan berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data kategori transaksi keuangan.', $e);
        }
    }

    public function show(int $id_kategori_transaksi): JsonResponse
    {
        try {
            $item = KategoriTransaksiKeuangan::query()->find($id_kategori_transaksi);
            if (!$item) {
                return $this->failure('Data kategori transaksi keuangan tidak ditemukan.', null, 404);
            }
            return $this->success('Data kategori transaksi keuangan berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail kategori transaksi keuangan.', $e);
        }
    }

    public function update(Request $request, int $id_kategori_transaksi): JsonResponse
    {
        try {
            $item = KategoriTransaksiKeuangan::query()->find($id_kategori_transaksi);
            if (!$item) {
                return $this->failure('Data kategori transaksi keuangan tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'kode' => ['sometimes', 'string', Rule::unique('kategori_transaksi_keuangan', 'kode')->ignore($id_kategori_transaksi, 'id_kategori_transaksi')],
                'nama' => ['sometimes', 'string'],
                'arah_transaksi' => ['sometimes', 'string'],
                'kelompok_laporan' => ['sometimes', 'string'],
                'pos_laporan' => ['nullable', 'string'],
                'perlu_verifikasi' => ['sometimes', 'boolean'],
                'status_aktif' => ['sometimes', 'boolean'],
                'deskripsi' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data kategori transaksi keuangan berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data kategori transaksi keuangan.', $e);
        }
    }

    public function destroy(int $id_kategori_transaksi): JsonResponse
    {
        try {
            $item = KategoriTransaksiKeuangan::query()->find($id_kategori_transaksi);
            if (!$item) {
                return $this->failure('Data kategori transaksi keuangan tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data kategori transaksi keuangan berhasil dihapus.', ['id_kategori_transaksi' => $id_kategori_transaksi]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data kategori transaksi keuangan.', $e);
        }
    }


}
