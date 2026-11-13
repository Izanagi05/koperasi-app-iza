<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\PembayaranPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PembayaranPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PembayaranPinjaman::query()->orderBy('id_pembayaran_pinjaman', 'desc')->paginate($perPage);
            return $this->success('Data pembayaran pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pembayaran pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            if (!$request->filled('nomor_kwitansi')) {
                $request->merge([
                    'nomor_kwitansi' => sprintf('KW-%s-%04d', now()->format('Ymd'), mt_rand(1000, 9999))
                ]);
            }
            $validated = $request->validate([
                'id_pinjaman' => ['required', 'integer', 'exists:pinjaman,id_pinjaman'],
                'id_angsuran' => ['nullable', 'integer', 'exists:angsuran_pinjaman,id_angsuran'],
                'nominal' => ['required', 'numeric'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', 'string'],
                'nomor_kwitansi' => ['required', 'string', Rule::unique('pembayaran_pinjaman', 'nomor_kwitansi')],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_pinjaman', 'id_transaksi_keuangan')],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'diverifikasi_pada' => ['nullable', 'date'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item = PembayaranPinjaman::query()->create($validated);

            // Integrasi otomatis pencatatan penerimaan kas di transaksi_keuangan
            try {
                \App\Services\KeuanganService::recordPembayaranPinjaman($item, $item->dicatat_oleh);
            } catch (\Throwable $e) {}

            return $this->success('Data pembayaran pinjaman berhasil ditambahkan.', $item->fresh(), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pembayaran pinjaman.', $e);
        }
    }

    public function show(int $id_pembayaran_pinjaman): JsonResponse
    {
        try {
            $item = PembayaranPinjaman::query()->find($id_pembayaran_pinjaman);
            if (!$item) {
                return $this->failure('Data pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            return $this->success('Data pembayaran pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pembayaran pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_pembayaran_pinjaman): JsonResponse
    {
        try {
            $item = PembayaranPinjaman::query()->find($id_pembayaran_pinjaman);
            if (!$item) {
                return $this->failure('Data pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_pinjaman' => ['sometimes', 'integer', 'exists:pinjaman,id_pinjaman'],
                'id_angsuran' => ['nullable', 'integer', 'exists:angsuran_pinjaman,id_angsuran'],
                'nominal' => ['sometimes', 'numeric'],
                'tanggal_pembayaran' => ['sometimes', 'date'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'nomor_kwitansi' => ['sometimes', 'string', Rule::unique('pembayaran_pinjaman', 'nomor_kwitansi')->ignore($id_pembayaran_pinjaman, 'id_pembayaran_pinjaman')],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_pinjaman', 'id_transaksi_keuangan')->ignore($id_pembayaran_pinjaman, 'id_pembayaran_pinjaman')],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'diverifikasi_pada' => ['nullable', 'date'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();

            if (!$item->id_transaksi_keuangan) {
                try {
                    \App\Services\KeuanganService::recordPembayaranPinjaman($item, $item->dicatat_oleh);
                } catch (\Throwable $e) {}
            }

            return $this->success('Data pembayaran pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pembayaran pinjaman.', $e);
        }
    }

    public function destroy(int $id_pembayaran_pinjaman): JsonResponse
    {
        try {
            $item = PembayaranPinjaman::query()->find($id_pembayaran_pinjaman);
            if (!$item) {
                return $this->failure('Data pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            return $this->failure('Pembayaran pinjaman merupakan riwayat pelunasan piutang. Hard delete dinonaktifkan; koreksi harus melalui pembatalan dan jurnal pembalik.', ['id_pembayaran_pinjaman' => $id_pembayaran_pinjaman], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pembayaran pinjaman.', $e);
        }
    }


}
