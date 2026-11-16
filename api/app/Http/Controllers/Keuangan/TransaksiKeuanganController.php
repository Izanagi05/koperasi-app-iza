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
    public function overview(): JsonResponse
    {
        try {
            $data = \App\Services\KeuanganService::getRingkasanKeuangan();
            return $this->success('Ringkasan keuangan berhasil diambil.', $data);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil ringkasan keuangan.', $e);
        }
    }

    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = TransaksiKeuangan::query()
                ->with(['kategori', 'akunKasAsal', 'akunKasTujuan', 'pencatat:id,name,email', 'pemeriksa:id,name,email'])
                ->orderBy('id_transaksi_keuangan', 'desc')
                ->paginate($perPage);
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
            if (!$request->filled('nomor_transaksi')) {
                $kategori = \App\Models\Keuangan\KategoriTransaksiKeuangan::find($request->input('id_kategori_transaksi'));
                $arah = $kategori ? strtolower($kategori->arah_transaksi) : 'masuk';
                $prefix = $arah === 'masuk' ? 'TRX-IN' : ($arah === 'keluar' ? 'TRX-OUT' : 'TRX-MUT');
                $request->merge([
                    'nomor_transaksi' => \App\Services\NomorUnikService::generateNomorTransaksiKeuangan($prefix)
                ]);
            }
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

            // Isi akun kas default jika keduanya null
            $kategori = \App\Models\Keuangan\KategoriTransaksiKeuangan::find($validated['id_kategori_transaksi']);
            $arah = $kategori ? strtolower($kategori->arah_transaksi) : 'masuk';

            if (empty($validated['id_akun_kas_asal']) && empty($validated['id_akun_kas_tujuan'])) {
                $akunDefault = \App\Services\KeuanganService::getDefaultAkunKasBank($validated['metode_pembayaran'] ?? 'tunai', $arah);
                if ($akunDefault) {
                    if ($arah === 'masuk') {
                        $validated['id_akun_kas_tujuan'] = $akunDefault->id_akun_kas_bank;
                    } else {
                        $validated['id_akun_kas_asal'] = $akunDefault->id_akun_kas_bank;
                    }
                }
            }

            // Validasi kecukupan saldo jika transaksi keluar / transfer asal
            if (($arah === 'keluar' || $arah === 'mutasi') && !empty($validated['id_akun_kas_asal'])) {
                $statusTrx = strtolower($validated['status'] ?? 'dibukukan');
                if (in_array($statusTrx, ['dibukukan', 'terverifikasi'])) {
                    $saldoTersedia = \App\Services\KeuanganService::getSaldoAkunKasBank((int) $validated['id_akun_kas_asal']);
                    $nominalKeluar = (float) $validated['nominal'];
                    if ($saldoTersedia < $nominalKeluar) {
                        return $this->failure(
                            sprintf(
                                'Saldo kas/bank tidak mencukupi untuk pengeluaran. Saldo tersedia: Rp %s, nominal pengeluaran: Rp %s.',
                                number_format($saldoTersedia, 2, ',', '.'),
                                number_format($nominalKeluar, 2, ',', '.')
                            ),
                            ['nominal' => ['Saldo kas/bank tidak mencukupi.']],
                            422
                        );
                    }
                }
            }

            try {
                $item = TransaksiKeuangan::query()->create($validated);
            } catch (\Illuminate\Database\QueryException $e) {
                if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'transaksi_keuangan_pkey')) {
                    \App\Services\NomorUnikService::syncSequence('transaksi_keuangan', 'id_transaksi_keuangan');
                    $item = TransaksiKeuangan::query()->create($validated);
                } else {
                    throw $e;
                }
            }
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
            return $this->failure('Transaksi keuangan merupakan jejak kas/bank. Hard delete dinonaktifkan; pembatalan harus melalui proses pembatalan dan jurnal pembalik.', ['id_transaksi_keuangan' => $id_transaksi_keuangan], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data transaksi keuangan.', $e);
        }
    }


}
