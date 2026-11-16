<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Shu\HasilShuPenerima;
use App\Models\Shu\PembayaranShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PembayaranShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $query = PembayaranShu::query()
                ->with(['transaksiKeuangan', 'pencatat'])
                ->orderBy('id_pembayaran_shu', 'desc');

            $filterId = $request->query('id_hasil_shu_penerima') ?? $request->query('id_hasil_shu');
            if ($filterId) {
                $val = (int) $filterId;
                $query->where(function ($q) use ($val) {
                    $q->where('id_hasil_shu', $val)
                      ->orWhereHas('hasilShu', fn ($hq) => $hq->where('id_periode_shu', $val));
                });
                return $this->success('Data pembayaran shu berhasil diambil.', $query->get());
            }

            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);
            $items = $query->paginate($perPage);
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
            $user = auth('api')->user();

            // Normalisasi payload camelCase dari FE (shuApi.payRecipient)
            $merge = [];
            if (!$request->filled('id_hasil_shu') && ($request->filled('recipientId') || $request->filled('recipientResultId'))) {
                $merge['id_hasil_shu'] = (int) ($request->input('recipientId') ?? $request->input('recipientResultId'));
            }
            if (!$request->filled('nominal_pembayaran') && $request->filled('amount')) {
                $merge['nominal_pembayaran'] = (float) $request->input('amount');
            }
            if (!$request->filled('tanggal_pembayaran') && $request->filled('paymentDate')) {
                $merge['tanggal_pembayaran'] = $request->input('paymentDate');
            }
            if (!$request->filled('metode_pembayaran') && $request->filled('method')) {
                $rawMethod = strtolower(trim((string) $request->input('method')));
                $merge['metode_pembayaran'] = in_array($rawMethod, ['transfer', 'qris'], true) ? 'transfer' : 'tunai';
            }
            if (!$request->filled('catatan') && $request->filled('notes')) {
                $merge['catatan'] = $request->input('notes');
            }
            if (!$request->filled('dicatat_oleh')) {
                $merge['dicatat_oleh'] = $user ? $user->id : 1;
            }
            if (!$request->filled('nomor_referensi')) {
                $merge['nomor_referensi'] = \App\Services\NomorUnikService::generateNomorReferensiShu();
            }
            if (!empty($merge)) {
                $request->merge($merge);
            }

            $validated = $request->validate([
                'id_hasil_shu' => ['required', 'integer', 'exists:hasil_shu_penerima,id_hasil_shu'],
                'nominal_pembayaran' => ['required', 'numeric', 'gt:0'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', Rule::in(['tunai', 'transfer', 'simpanan', 'pemindahbukuan'])],
                'nomor_referensi' => ['nullable', 'string'],
                'status' => ['sometimes', Rule::in(['menunggu', 'dibayar', 'diterima', 'ditolak'])],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_shu', 'id_transaksi_keuangan')],
                'dicatat_oleh' => ['required', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);

            $idAkunKasBank = $request->input('id_akun_kas_bank') ?? $request->input('cashBankAccountId');
            $idAkunKasBank = $idAkunKasBank ? (int) $idAkunKasBank : null;

            $item = DB::transaction(function () use ($validated, $idAkunKasBank) {
                $penerima = HasilShuPenerima::query()->lockForUpdate()->findOrFail($validated['id_hasil_shu']);
                $sisaShu = max(0.0, round((float) $penerima->nominal_shu_bersih - (float) $penerima->total_dibayar, 2));

                if ((float) $validated['nominal_pembayaran'] > $sisaShu + 0.01) {
                    throw ValidationException::withMessages([
                        'nominal_pembayaran' => ['Nominal pembayaran SHU melebihi sisa hak SHU bersih penerima (Rp ' . number_format($sisaShu, 0, ',', '.') . ').'],
                    ]);
                }

                $validated['status'] = $validated['status'] ?? 'dibayar';
                try {
                    $created = PembayaranShu::query()->create($validated);
                } catch (\Illuminate\Database\QueryException $e) {
                    \App\Services\NomorUnikService::syncSequence('pembayaran_shu', 'id_pembayaran_shu');
                    $created = PembayaranShu::query()->create($validated);
                }

                $newTotal = round((float) $penerima->total_dibayar + (float) $created->nominal_pembayaran, 2);
                $st = $newTotal >= (float) $penerima->nominal_shu_bersih - 0.01 ? 'lunas' : 'sebagian';
                $penerima->update([
                    'total_dibayar' => $newTotal,
                    'status_pembayaran' => $st,
                ]);

                \App\Services\KeuanganService::recordPembayaranShu($created, $created->dicatat_oleh, $idAkunKasBank);

                return $created->fresh(['transaksiKeuangan', 'pencatat']);
            });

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
