<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\PembayaranShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PembayaranShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = PembayaranShu::query()->orderBy('id_pembayaran_shu', 'desc')->paginate($perPage);
            return $this->success('Data pembayaran shu berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pembayaran shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'id_hasil_shu' => ['required', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'nominal_pembayaran' => ['required', 'numeric'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', 'string'],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_shu', 'id_transaksi_keuangan')],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item = PembayaranShu::query()->create($validated);
            return $this->success('Data pembayaran shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pembayaran shu.', $e);
        }
    }

    public function show(int $id_pembayaran_shu): JsonResponse
    {
        try {
            $item = PembayaranShu::query()->find($id_pembayaran_shu);
            if (!$item) {
                return $this->failure('Data pembayaran shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data pembayaran shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pembayaran shu.', $e);
        }
    }

    public function update(Request $request, int $id_pembayaran_shu): JsonResponse
    {
        try {
            $item = PembayaranShu::query()->find($id_pembayaran_shu);
            if (!$item) {
                return $this->failure('Data pembayaran shu tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_hasil_shu' => ['sometimes', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'nominal_pembayaran' => ['sometimes', 'numeric'],
                'tanggal_pembayaran' => ['sometimes', 'date'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_shu', 'id_transaksi_keuangan')->ignore($id_pembayaran_shu, 'id_pembayaran_shu')],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data pembayaran shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pembayaran shu.', $e);
        }
    }

    public function destroy(int $id_pembayaran_shu): JsonResponse
    {
        try {
            $item = PembayaranShu::query()->find($id_pembayaran_shu);
            if (!$item) {
                return $this->failure('Data pembayaran shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data pembayaran shu berhasil dihapus.', ['id_pembayaran_shu' => $id_pembayaran_shu]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pembayaran shu.', $e);
        }
    }


}
