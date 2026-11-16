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
            if (!$request->filled('nomor_referensi')) {
                $request->merge(['nomor_referensi' => \App\Services\NomorUnikService::generateNomorReferensiShu()]);
            }

            $validated = $request->validate([
                'id_hasil_shu' => ['required', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'nominal_pembayaran' => ['required', 'numeric'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', Rule::in(['tunai', 'transfer', 'simpanan', 'pemindahbukuan'])],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', Rule::in(['menunggu', 'dibayar', 'diterima', 'ditolak'])],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_shu', 'id_transaksi_keuangan')],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item = PembayaranShu::query()->create($validated);

            // Update status & total dibayar di hasil_shu_penerima
            try {
                $penerima = \App\Models\Shu\HasilShuPenerima::find($item->id_hasil_shu);
                if ($penerima) {
                    $newTotal = (float) $penerima->total_dibayar + (float) $item->nominal_pembayaran;
                    $st = $newTotal >= (float) $penerima->nominal_shu_bersih ? 'lunas' : 'sebagian';
                    $penerima->update([
                        'total_dibayar' => $newTotal,
                        'status_pembayaran' => $st,
                    ]);
                }
                \App\Services\KeuanganService::recordPembayaranShu($item, $item->dicatat_oleh);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Sinkronisasi keuangan pembayaran SHU gagal: ' . $e->getMessage());
            }

            return $this->success('Data pembayaran shu berhasil ditambahkan.', $item->fresh(), 201);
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
                'metode_pembayaran' => ['sometimes', Rule::in(['tunai', 'transfer', 'simpanan', 'pemindahbukuan'])],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', Rule::in(['menunggu', 'dibayar', 'diterima', 'ditolak'])],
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
            return $this->failure('Pembayaran SHU merupakan riwayat penyelesaian kewajiban. Hard delete dinonaktifkan; koreksi harus melalui pembatalan dan jurnal pembalik.', ['id_pembayaran_shu' => $id_pembayaran_shu], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pembayaran shu.', $e);
        }
    }


}
