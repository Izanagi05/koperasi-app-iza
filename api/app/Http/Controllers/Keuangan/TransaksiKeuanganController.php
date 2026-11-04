<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Controllers\Controller;
use App\Models\Keuangan\TransaksiKeuangan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class TransaksiKeuanganController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = TransaksiKeuangan::query()->orderBy('id_transaksi_keuangan', 'desc')->paginate($perPage);
            return $this->success('Data transaksi keuangan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data transaksi keuangan.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nomor_transaksi' => ['required', 'string', Rule::unique('transaksi_keuangan', 'nomor_transaksi')],
                'id_kategori_transaksi' => ['required', 'integer', 'exists:kategori_transaksi_keuangan,id_kategori_transaksi'],
                'nominal' => ['required', 'numeric'],
                'tanggal_transaksi' => ['required', 'date'],
                'metode_pembayaran' => ['nullable', 'string'],
                'id_akun_kas_asal' => ['nullable', 'integer', 'exists:akun_kas_bank,id_akun_kas_bank'],
                'id_akun_kas_tujuan' => ['nullable', 'integer', 'exists:akun_kas_bank,id_akun_kas_bank'],
                'referensi_modul' => ['nullable', 'string'],
                'referensi_id' => ['nullable', 'integer', 'min:0'],
                'deskripsi' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'diverifikasi_pada' => ['nullable', 'date'],
            ]);
            $item = TransaksiKeuangan::query()->create($validated);
            return $this->success('Data transaksi keuangan berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data transaksi keuangan.', $e);
        }
    }

    public function show(int $id_transaksi_keuangan): JsonResponse
    {
        try {
            $item = TransaksiKeuangan::query()->find($id_transaksi_keuangan);
            if (!$item) {
                return $this->failure('Data transaksi keuangan tidak ditemukan.', null, 404);
            }
            return $this->success('Data transaksi keuangan berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail transaksi keuangan.', $e);
        }
    }

    public function update(Request $request, int $id_transaksi_keuangan): JsonResponse
    {
        try {
            $item = TransaksiKeuangan::query()->find($id_transaksi_keuangan);
            if (!$item) {
                return $this->failure('Data transaksi keuangan tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'nomor_transaksi' => ['sometimes', 'string', Rule::unique('transaksi_keuangan', 'nomor_transaksi')->ignore($id_transaksi_keuangan, 'id_transaksi_keuangan')],
                'id_kategori_transaksi' => ['sometimes', 'integer', 'exists:kategori_transaksi_keuangan,id_kategori_transaksi'],
                'nominal' => ['sometimes', 'numeric'],
                'tanggal_transaksi' => ['sometimes', 'date'],
                'metode_pembayaran' => ['nullable', 'string'],
                'id_akun_kas_asal' => ['nullable', 'integer', 'exists:akun_kas_bank,id_akun_kas_bank'],
                'id_akun_kas_tujuan' => ['nullable', 'integer', 'exists:akun_kas_bank,id_akun_kas_bank'],
                'referensi_modul' => ['nullable', 'string'],
                'referensi_id' => ['nullable', 'integer', 'min:0'],
                'deskripsi' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'diverifikasi_pada' => ['nullable', 'date'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data transaksi keuangan berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data transaksi keuangan.', $e);
        }
    }

    public function destroy(int $id_transaksi_keuangan): JsonResponse
    {
        try {
            $item = TransaksiKeuangan::query()->find($id_transaksi_keuangan);
            if (!$item) {
                return $this->failure('Data transaksi keuangan tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data transaksi keuangan berhasil dihapus.', ['id_transaksi_keuangan' => $id_transaksi_keuangan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data transaksi keuangan.', $e);
        }
    }


}
