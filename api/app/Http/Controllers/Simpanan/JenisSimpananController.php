<?php

namespace App\Http\Controllers\Simpanan;

use App\Http\Controllers\Controller;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Simpanan\Simpanan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class JenisSimpananController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $items = JenisSimpanan::query()->orderBy('id_jenis_simpanan', 'desc')->paginate($perPage);
            return $this->success('Data jenis simpanan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data jenis simpanan.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'kode' => ['required', 'string', Rule::unique('jenis_simpanan', 'kode')],
                'nama' => ['required', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'nominal_standar' => ['nullable', 'numeric'],
                'wajib_dibayar' => ['sometimes', 'boolean'],
                'status_aktif' => ['sometimes', 'boolean'],
            ]);

            $errorResponse = $this->validateAndRoundNominal($validated);
            if ($errorResponse) {
                return $errorResponse;
            }

            $currentUser = $request->user('api');

            $item = DB::transaction(function () use ($validated, $currentUser, $request) {
                $created = JenisSimpanan::query()->create($validated);

                try {
                    DB::table('log_audit')->insert([
                        'id_pengguna' => $currentUser ? $currentUser->id : 1,
                        'id_peran' => $currentUser ? ($currentUser->id_peran ?? 1) : 1,
                        'aksi' => 'CREATE_JENIS_SIMPANAN',
                        'modul' => 'simpanan',
                        'nama_tabel' => 'jenis_simpanan',
                        'id_data' => (string) $created->id_jenis_simpanan,
                        'deskripsi' => "Membuat jenis simpanan baru: {$created->kode} ({$created->nama}), nominal: Rp" . number_format((float) ($created->nominal_standar ?? 0), 0, ',', '.') . ", wajib: " . ($created->wajib_dibayar ? 'Ya' : 'Tidak'),
                        'data_sebelumnya' => null,
                        'data_sesudahnya' => json_encode($created->toArray()),
                        'alamat_ip' => $request->ip(),
                        'agen_pengguna' => substr($request->userAgent() ?? '', 0, 255),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                } catch (\Throwable $e) {
                }

                return $created;
            });

            return $this->success('Data jenis simpanan berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data jenis simpanan.', $e);
        }
    }

    public function show(int $id_jenis_simpanan): JsonResponse
    {
        try {
            $item = JenisSimpanan::query()->find($id_jenis_simpanan);
            if (!$item) {
                return $this->failure('Data jenis simpanan tidak ditemukan.', null, 404);
            }

            return $this->success('Data jenis simpanan berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail jenis simpanan.', $e);
        }
    }

    public function update(Request $request, int $id_jenis_simpanan): JsonResponse
    {
        try {
            $item = JenisSimpanan::query()->find($id_jenis_simpanan);
            if (!$item) {
                return $this->failure('Data jenis simpanan tidak ditemukan.', null, 404);
            }

            $validated = $request->validate([
                'kode' => ['sometimes', 'string', Rule::unique('jenis_simpanan', 'kode')->ignore($id_jenis_simpanan, 'id_jenis_simpanan')],
                'nama' => ['sometimes', 'string'],
                'deskripsi' => ['nullable', 'string'],
                'nominal_standar' => ['nullable', 'numeric'],
                'wajib_dibayar' => ['sometimes', 'boolean'],
                'status_aktif' => ['sometimes', 'boolean'],
            ]);

            // Proteksi integritas perubahan kode master data pokok dan relasi
            if (array_key_exists('kode', $validated) && strtoupper(trim($validated['kode'])) !== strtoupper(trim($item->kode))) {
                if (strtoupper(trim($item->kode)) === 'POKOK') {
                    return $this->failure('Kode master Simpanan Pokok (POKOK) adalah master data dasar koperasi dan kodenya tidak boleh diubah.', null, 422);
                }
                $hasAccounts = Simpanan::where('id_jenis_simpanan', $id_jenis_simpanan)->exists();
                if ($hasAccounts) {
                    return $this->failure('Kode jenis simpanan ini tidak dapat diubah karena sudah memiliki rekening simpanan anggota terkait.', null, 422);
                }
            }

            $errorResponse = $this->validateAndRoundNominal($validated, $item->kode);
            if ($errorResponse) {
                return $errorResponse;
            }

            $currentUser = $request->user('api');

            $updated = DB::transaction(function () use ($item, $validated, $id_jenis_simpanan, $currentUser, $request) {
                $dataSebelumnya = $item->toArray();

                $item->fill($validated);
                $item->save();

                // Jika jenis simpanan adalah POKOK dan nominal_standar diubah, selaraskan target_simpanan pada akun simpanan terkait
                $kode = strtoupper(trim($item->kode ?? ''));
                if ($kode === 'POKOK' && array_key_exists('nominal_standar', $validated)) {
                    $targetBaru = (float) ($validated['nominal_standar'] ?? 1000000.0);
                    if ($targetBaru > 0) {
                        Simpanan::where('id_jenis_simpanan', $id_jenis_simpanan)
                            ->update(['target_simpanan' => $targetBaru]);
                    }
                }

                try {
                    DB::table('log_audit')->insert([
                        'id_pengguna' => $currentUser ? $currentUser->id : 1,
                        'id_peran' => $currentUser ? ($currentUser->id_peran ?? 1) : 1,
                        'aksi' => 'UPDATE_JENIS_SIMPANAN',
                        'modul' => 'simpanan',
                        'nama_tabel' => 'jenis_simpanan',
                        'id_data' => (string) $id_jenis_simpanan,
                        'deskripsi' => "Memperbarui aturan jenis simpanan {$item->kode} ({$item->nama}): nominal standar Rp" . number_format((float) ($item->nominal_standar ?? 0), 0, ',', '.') . ", kewajiban: " . ($item->wajib_dibayar ? 'Wajib' : 'Sukarela'),
                        'data_sebelumnya' => json_encode($dataSebelumnya),
                        'data_sesudahnya' => json_encode($item->fresh()->toArray()),
                        'alamat_ip' => $request->ip(),
                        'agen_pengguna' => substr($request->userAgent() ?? '', 0, 255),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                } catch (\Throwable $e) {
                }

                return $item->fresh();
            });

            return $this->success('Data jenis simpanan berhasil diperbarui.', $updated);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data jenis simpanan.', $e);
        }
    }

    public function destroy(Request $request, int $id_jenis_simpanan): JsonResponse
    {
        try {
            $item = JenisSimpanan::query()->find($id_jenis_simpanan);
            if (!$item) {
                return $this->failure('Data jenis simpanan tidak ditemukan.', null, 404);
            }

            // Proteksi master data pokok dan integritas relasi FK (BUG-020)
            if (strtoupper(trim($item->kode)) === 'POKOK') {
                return $this->failure('Jenis Simpanan Pokok (POKOK) adalah master data dasar koperasi dan tidak boleh dihapus.', null, 422);
            }

            $hasAccounts = \App\Models\Simpanan\Simpanan::where('id_jenis_simpanan', $id_jenis_simpanan)->exists();
            if ($hasAccounts) {
                return $this->failure('Jenis simpanan ini tidak dapat dihapus karena sudah memiliki rekening simpanan anggota terkait.', null, 422);
            }

            $currentUser = $request->user('api');

            DB::transaction(function () use ($item, $id_jenis_simpanan, $currentUser, $request) {
                $dataSebelumnya = $item->toArray();

                $item->delete();

                try {
                    DB::table('log_audit')->insert([
                        'id_pengguna' => $currentUser ? $currentUser->id : 1,
                        'id_peran' => $currentUser ? ($currentUser->id_peran ?? 1) : 1,
                        'aksi' => 'DELETE_JENIS_SIMPANAN',
                        'modul' => 'simpanan',
                        'nama_tabel' => 'jenis_simpanan',
                        'id_data' => (string) $id_jenis_simpanan,
                        'deskripsi' => "Menghapus jenis simpanan: {$item->kode} ({$item->nama})",
                        'data_sebelumnya' => json_encode($dataSebelumnya),
                        'data_sesudahnya' => null,
                        'alamat_ip' => $request->ip(),
                        'agen_pengguna' => substr($request->userAgent() ?? '', 0, 255),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                } catch (\Throwable $e) {
                }
            });

            return $this->success('Data jenis simpanan berhasil dihapus.', ['id_jenis_simpanan' => $id_jenis_simpanan]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data jenis simpanan.', $e);
        }
    }

    /**
     * Validasi nominal standar:
     * - Minimal pembulatan kelipatan 500 perak.
     * - Tidak boleh iseng mengisi nominal kecil di bawah batas (misal Rp 10).
     * - Khusus Simpanan Pokok (POKOK), minimal Rp 5.000.
     * - Untuk jenis lain yang bernominal > 0, minimal Rp 500.
     * - Angka dengan pecahan/koma dibulatkan ke kelipatan Rp 500 terdekat.
     */
    private function validateAndRoundNominal(array &$validated, ?string $kode = null): ?JsonResponse
    {
        if (array_key_exists('nominal_standar', $validated) && $validated['nominal_standar'] !== null && $validated['nominal_standar'] !== '') {
            $raw = (float) $validated['nominal_standar'];
            if ($raw <= 0) {
                $validated['nominal_standar'] = 0;
                return null;
            }

            $kodeUpper = strtoupper(trim($kode ?? $validated['kode'] ?? ''));

            // Khusus Simpanan Pokok: minimal Rp 5.000 (menolak input iseng misal Rp 10)
            if ($kodeUpper === 'POKOK' && $raw < 5000.0) {
                return $this->failure('Nominal Simpanan Pokok minimal adalah Rp 5.000 dan harus dalam kelipatan Rp 500.', [
                    'nominal_standar' => ['Nominal Simpanan Pokok tidak boleh kurang dari Rp 5.000. Input Rp 10 atau receh tidak diizinkan.']
                ], 422);
            }

            // Untuk jenis simpanan lainnya: minimal Rp 500
            if ($raw < 500.0) {
                return $this->failure('Nominal standar minimal adalah Rp 500 dengan pembulatan kelipatan Rp 500.', [
                    'nominal_standar' => ['Nominal standar tidak boleh kurang dari Rp 500. Pembulatan minimal adalah 500 perak.']
                ], 422);
            }

            // Pembulatan ke kelipatan 500 perak (contoh: 1.000.010 atau 1.000.000,10 dibulatkan menjadi 1.000.000)
            $rounded = round($raw / 500.0) * 500.0;
            if ($rounded < 500.0) {
                $rounded = 500.0;
            }

            $validated['nominal_standar'] = $rounded;
        }

        return null;
    }
}
