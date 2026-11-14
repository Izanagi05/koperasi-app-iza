<?php

namespace App\Http\Controllers\Simpanan;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class TransaksiSimpananController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

            $items = TransaksiSimpanan::query()
                ->whereHas('anggota', function ($query) {
                    $query->where('status_keanggotaan', '!=', 'pending');
                })
                ->orderBy('id_transaksi_simpanan', 'desc')
                ->with('simpanan.jenisSimpanan', 'anggota')
                ->paginate($perPage);

            return $this->success('Data transaksi simpanan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data transaksi simpanan.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            // Jika id_simpanan belum ada tetapi id_jenis_simpanan atau tipe dikirim, cari atau buat akun simpanan yang sesuai
            if (!$request->filled('id_simpanan') || (int) $request->input('id_simpanan') <= 0) {
                $idAnggota = $request->input('id_anggota');
                $idJenisSimpanan = $request->input('id_jenis_simpanan');

                if (!$idJenisSimpanan && $request->filled('tipe')) {
                    // $tipeKode = strtoupper((string) $request->input('tipe'));
                    $jenis = \App\Models\Simpanan\JenisSimpanan::where('id_jenis_simpanan', $idJenisSimpanan)->first();
                    if ($jenis) {
                        $idJenisSimpanan = $jenis->id_jenis_simpanan;
                    }
                }

                if ($idAnggota && $idJenisSimpanan) {
                    $simpananAkun = \App\Models\Simpanan\Simpanan::firstOrCreate(
                        [
                            'id_anggota' => $idAnggota,
                            'id_jenis_simpanan' => $idJenisSimpanan,
                        ],
                        [
                            'nomor_rekening_simpanan' => sprintf('SMP-%04d-%02d', $idAnggota, $idJenisSimpanan),
                            'tanggal_dibuka' => now()->toDateString(),
                            'status' => 'aktif',
                        ]
                    );
                    $request->merge(['id_simpanan' => $simpananAkun->id_simpanan]);
                }
            }

            $validated = $request->validate([
                'id_simpanan' => ['required', 'integer', 'exists:simpanan,id_simpanan'],
                'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'nominal' => ['required', 'numeric'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', 'string'],
                'periode' => ['nullable', 'string', 'max:7'],
                'status' => ['sometimes', 'string', Rule::in(['menunggu', 'diterima', 'ditolak'])],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $item = TransaksiSimpanan::query()->create($validated);

            // Jika status langsung diterima, otomatis catat ke transaksi_keuangan
            if (in_array(strtolower($item->status ?? ''), ['diterima', 'confirmed', 'terverifikasi'])) {
                try {
                    \App\Services\KeuanganService::recordSimpanan($item, $item->dicatat_oleh);
                } catch (\Throwable $e) {
                }
            }

            return $this->success('Data transaksi simpanan berhasil ditambahkan.', $item->fresh()->load(['simpanan.jenisSimpanan', 'anggota']), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data transaksi simpanan.', $e);
        }
    }
    public function storeAnggotaMenungguSp(Request $request): JsonResponse
    {
        try {
            // Jika id_simpanan belum ada tetapi id_jenis_simpanan atau tipe dikirim, cari atau buat akun simpanan yang sesuai
            if (!$request->filled('id_simpanan') || (int) $request->input('id_simpanan') <= 0) {
                $idAnggota = $request->input('id_anggota');
                $idJenisSimpanan = $request->input('id_jenis_simpanan');

                if (!$idJenisSimpanan && $request->filled('tipe')) {
                    // $tipeKode = strtoupper((string) $request->input('tipe'));
                    $jenis = \App\Models\Simpanan\JenisSimpanan::where('id_jenis_simpanan', $idJenisSimpanan)->first();
                    if ($jenis) {
                        $idJenisSimpanan = $jenis->id_jenis_simpanan;
                    }
                }

                if ($idAnggota && $idJenisSimpanan) {
                    $simpananAkun = \App\Models\Simpanan\Simpanan::firstOrCreate(
                        [
                            'id_anggota' => $idAnggota,
                            'id_jenis_simpanan' => $idJenisSimpanan,
                        ],
                        [
                            'nomor_rekening_simpanan' => sprintf('SMP-%04d-%02d', $idAnggota, $idJenisSimpanan),
                            'tanggal_dibuka' => now()->toDateString(),
                            'status' => 'aktif',
                        ]
                    );
                    $request->merge(['id_simpanan' => $simpananAkun->id_simpanan]);
                }
            }
            $rulesAmountMenungguSp = 100000;
            $validated = $request->validate([
                'id_simpanan' => ['required', 'integer', 'exists:simpanan,id_simpanan'],
                'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'nominal' => ['required', 'numeric'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', 'string'],
                'periode' => ['nullable', 'string', 'max:7'],
                'status' => ['sometimes', 'string', Rule::in(['menunggu', 'diterima', 'ditolak'])],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);
            $validated['nominal'] = $rulesAmountMenungguSp;
            // echo $validated['nominal'];
            $item = TransaksiSimpanan::query()->create($validated);

            // Jika status langsung diterima, otomatis catat ke transaksi_keuangan
            if (in_array(strtolower($item->status ?? ''), ['diterima', 'confirmed', 'terverifikasi'])) {
                try {
                    \App\Services\KeuanganService::recordSimpanan($item, $item->dicatat_oleh);
                } catch (\Throwable $e) {
                }
            }

            return $this->success('Data transaksi simpanan berhasil ditambahkan.', $item->fresh()->load(['simpanan.jenisSimpanan', 'anggota']), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data transaksi simpanan.', $e);
        }
    }
    public function show(int $id_transaksi_simpanan): JsonResponse
    {
        try {
            $item = TransaksiSimpanan::query()->find($id_transaksi_simpanan);
            if (!$item) {
                return $this->failure('Data transaksi simpanan tidak ditemukan.', null, 404);
            }
            return $this->success('Data transaksi simpanan berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail transaksi simpanan.', $e);
        }
    }

    public function update(Request $request, int $id_transaksi_simpanan): JsonResponse
    {
        try {
            $item = TransaksiSimpanan::query()->find($id_transaksi_simpanan);

            if (!$item) {
                return $this->failure('Data transaksi simpanan tidak ditemukan.', null, 404);
            }

            $validated = $request->validate([
                'id_simpanan' => ['sometimes', 'integer', 'exists:simpanan,id_simpanan'],
                'id_anggota' => ['sometimes', 'integer', 'exists:anggota,id_anggota'],
                'nominal' => ['sometimes', 'numeric'],
                'tanggal_pembayaran' => ['sometimes', 'date'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'periode' => ['nullable', 'string', 'max:7'],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);

            $item->fill($validated);
            $item->save();

            $item->load('simpanan.jenisSimpanan');

            $statusDiterima = in_array(
                strtolower($item->status ?? ''),
                ['diterima', 'confirmed', 'terverifikasi']
            );

            if ($statusDiterima && !$item->id_transaksi_keuangan) {
                try {
                    $user = $request->user('api');

                    \App\Services\KeuanganService::recordSimpanan(
                        $item,
                        $user ? $user->id : $item->dicatat_oleh
                    );
                } catch (\Throwable $e) {
                }
            }

            if (
                $statusDiterima &&
                strtoupper($item->simpanan->jenisSimpanan->kode ?? '') === 'POKOK'
            ) {
                $anggota = Anggota::query()->find($item->id_anggota);
                $user = User::query()->find($anggota->id_pengguna);

                if (!$anggota || !$user) {
                    return $this->failure('Data anggota tidak ditemukan.', null, 404);
                }
                $anggota->refresh();
                $user->refresh();
                if (
                    $anggota->status_keanggotaan === 'menunggu_sp' &&
                    $anggota->total_simpanan_pokok >= 100000
                ) {
                    $user->id_peran = 3;
                    $anggota->status_keanggotaan = 'aktif';
                    $user->save();
                    $anggota->save();
                }
            }
            return $this->success(
                'Data transaksi simpanan berhasil diperbarui.',
                $item->fresh()->load(['simpanan.jenisSimpanan', 'anggota'])
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data transaksi simpanan.', $e);
        }
    }

    public function destroy(int $id_transaksi_simpanan): JsonResponse
    {
        try {
            $item = TransaksiSimpanan::query()->find($id_transaksi_simpanan);
            if (!$item) {
                return $this->failure('Data transaksi simpanan tidak ditemukan.', null, 404);
            }
            return $this->failure('Transaksi simpanan merupakan riwayat saldo anggota. Hard delete dinonaktifkan; gunakan proses pembatalan yang menyimpan alasan dan audit.', ['id_transaksi_simpanan' => $id_transaksi_simpanan], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data transaksi simpanan.', $e);
        }
    }
}
