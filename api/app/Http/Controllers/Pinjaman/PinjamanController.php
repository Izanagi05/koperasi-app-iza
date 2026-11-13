<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\Pinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use Throwable;

class PinjamanController extends Controller
{
    /**
     * Mengambil data pinjaman.
     * Pengurus dapat melihat seluruh pinjaman.
     * Anggota hanya dapat melihat pinjamannya sendiri.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $query = Pinjaman::query();

            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$this->isPengelola($role)) {
                $idAnggota = $this->getIdAnggota($user);

                if ($idAnggota) {
                    $query->where('id_anggota', $idAnggota);
                } else {
                    $query->whereRaw('1 = 0');
                }
            }

            $items = $query
                ->orderBy('id_pinjaman', 'desc')
                ->with([
                    'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                    'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                    'periode',
                ])
                ->paginate($perPage);

            return $this->success('Data pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pinjaman.', $e);
        }
    }

    /**
     * Pengajuan pinjaman dari sisi anggota.
     *
     * id_anggota diambil dari relasi user->anggota.
     * Anggota tidak dapat menentukan status dan nominal yang disetujui.
     */
    public function storeDariAnggota(Request $request): JsonResponse
    {
        try {
            $user = $request->user('api');

            if (!$user) {
                return $this->failure('Pengguna belum terautentikasi.', null, 401);
            }

            $idAnggota = $this->getIdAnggota($user);

            if (!$idAnggota) {
                return $this->failure(
                    'Akun ini tidak terhubung dengan data anggota.',
                    null,
                    403
                );
            }

            $validated = $request->validate([
                'id_jenis_pinjaman' => [
                    'required',
                    'integer',
                    'exists:jenis_pinjaman,id_jenis_pinjaman',
                ],
                'skema_pembayaran' => [
                    'required',
                    'string',
                    Rule::in(['tetap', 'bebas']),
                ],
                'jumlah_pokok_pengajuan' => [
                    'required',
                    'numeric',
                    'min:0.01',
                ],
                'tenor_bulan_diajukan' => [
                    'required',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'tujuan' => ['nullable', 'string'],
            ]);

            $item = $this->buatPengajuan(
                $idAnggota,
                $validated,
                $user->getAuthIdentifier()
            );

            return $this->success(
                'Pengajuan pinjaman berhasil dibuat.',
                $item,
                201
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal membuat pengajuan pinjaman.', $e);
        }
    }

    /**
     * Pengajuan pinjaman yang diinput oleh pengurus.
     *
     * id_anggota ditentukan oleh pengurus.
     * Status awal tetap diajukan, tidak langsung disetujui.
     */
    public function storeDariPengurus(Request $request): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$user || !$this->isPetugas($role)) {
                return $this->failure(
                    'Anda tidak memiliki akses untuk membuat pengajuan pinjaman.',
                    null,
                    403
                );
            }

            $validated = $request->validate([
                'id_anggota' => [
                    'required',
                    'integer',
                    'exists:anggota,id_anggota',
                ],
                'id_jenis_pinjaman' => [
                    'required',
                    'integer',
                    'exists:jenis_pinjaman,id_jenis_pinjaman',
                ],
                'skema_pembayaran' => [
                    'required',
                    'string',
                    Rule::in(['tetap', 'bebas']),
                ],
                'jumlah_pokok_pengajuan' => [
                    'required',
                    'numeric',
                    'min:0.01',
                ],
                'tenor_bulan_diajukan' => [
                    'required',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'tujuan' => ['nullable', 'string'],
            ]);
            // echo $validated['id_anggota'];
            // die;
            $item = $this->buatPengajuan(
                $validated['id_anggota'],
                $validated,
                $user->getAuthIdentifier()
            );

            return $this->success(
                'Pengajuan pinjaman berhasil ditambahkan.',
                $item,
                201
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan pengajuan pinjaman.', $e);
        }
    }

    /**
     * Mengambil detail pinjaman.
     */
    public function show(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            $item = Pinjaman::query()
                ->with([
                    'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                    'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                    'periode','periode.angsuran', 'pencairan',
                ])
                ->find($id_pinjaman);

            if (!$item) {
                return $this->failure('Data pinjaman tidak ditemukan.', null, 404);
            }

            // if (
            //     !$this->isPengelola($role) &&
            //     (int) $item->id_anggota !== (int) $this->getIdAnggota($user)
            // ) {
            //     return $this->failure(
            //         'Anda tidak memiliki akses untuk melihat pinjaman ini.',
            //         null,
            //         403
            //     );
            // }

            return $this->success('Detail pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pinjaman.', $e);
        }
    }


    public function update(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$user) {
                return $this->failure('Pengguna belum terautentikasi.', null, 401);
            }

            $validated = $request->validate([
                'id_jenis_pinjaman' => [
                    'sometimes',
                    'integer',
                    'exists:jenis_pinjaman,id_jenis_pinjaman',
                ],
                'skema_pembayaran' => [
                    'sometimes',
                    'string',
                    Rule::in(['tetap', 'bebas']),
                ],
                'jumlah_pokok_pengajuan' => [
                    'sometimes',
                    'numeric',
                    'min:0.01',
                ],
                'tenor_bulan_diajukan' => [
                    'sometimes',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
                'tujuan' => ['sometimes', 'nullable', 'string'],
            ]);

            $item = DB::transaction(function () use (
                $id_pinjaman,
                $validated,
                $user,
                $role
            ) {
                $item = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($id_pinjaman);

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                $isPemilik = (int) $item->id_anggota ===
                    (int) $this->getIdAnggota($user);

                if (!$isPemilik && !$this->isPetugas($role)) {
                    throw ValidationException::withMessages([
                        'akses' => 'Anda tidak memiliki akses untuk memperbarui pinjaman ini.',
                    ]);
                }

                if ($item->status !== 'diajukan') {
                    throw ValidationException::withMessages([
                        'status' => 'Pengajuan hanya dapat diperbarui selama belum diproses persetujuannya.',
                    ]);
                }

                $idJenisPinjaman = $validated['id_jenis_pinjaman']
                    ?? $item->id_jenis_pinjaman;

                $jumlahPokok = $validated['jumlah_pokok_pengajuan']
                    ?? $item->jumlah_pokok_pengajuan;

                $this->validasiJenisPinjaman(
                    $idJenisPinjaman,
                    $jumlahPokok
                );

                $item->fill($validated);
                $item->diubah_oleh = $user->getAuthIdentifier();
                $item->save();

                return $item->fresh();
            });

            return $this->success(
                'Data pengajuan pinjaman berhasil diperbarui.',
                $item
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui pengajuan pinjaman.', $e);
        }
    }

    /**
     * Persetujuan pinjaman dua tahap.
     *
     * Tahap 1: Bendahara mengisi id_penyetuju_satu.
     * Tahap 2: Ketua mengisi id_penyetuju_dua dan menetapkan nominal serta tenor.
     *
     * Admin dapat menjalankan tahap yang belum terisi, tetapi tetap tidak
     * boleh menjadi kedua penyetuju pada pinjaman yang sama.
     */
    public function setujui(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$user || !in_array($role, ['admin', 'bendahara', 'ketua'], true)) {
                return $this->failure(
                    'Anda tidak memiliki akses untuk menyetujui pinjaman.',
                    null,
                    403
                );
            }

            $validated = $request->validate([
                'jumlah_pokok_disetujui' => [
                    'nullable',
                    'numeric',
                    'min:0.01',
                ],
                'tenor_bulan_disetujui' => [
                    'nullable',
                    'integer',
                    'min:1',
                    'max:65535',
                ],
            ]);

            $item = DB::transaction(function () use (
                $id_pinjaman,
                $validated,
                $user,
                $role
            ) {
                $item = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($id_pinjaman);

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                if ($item->status !== 'diajukan') {
                    throw ValidationException::withMessages([
                        'status' => 'Hanya pengajuan dengan status diajukan yang dapat disetujui.',
                    ]);
                }

                $idUser = $user->getAuthIdentifier();
                $waktuSekarang = now();

                /*
     * Penentuan persetujuan:
     * Bendahara mengisi kolom penyetuju pertama.
     * Ketua mengisi kolom penyetuju kedua.
     *
     * Admin tetap dapat mengisi tahap yang belum terisi.
     */
                $persetujuanPertama = $role === 'bendahara' ||
                    ($role === 'admin' && !$item->id_penyetuju_satu);

                $persetujuanKedua = $role === 'ketua' ||
                    ($role === 'admin' && $item->id_penyetuju_satu);

                if ($persetujuanPertama) {

                    if ($item->id_penyetuju_satu) {
                        throw ValidationException::withMessages([
                            'persetujuan' => 'Persetujuan Bendahara sudah dilakukan.',
                        ]);
                    }

                    // Kedua penyetuju harus merupakan pengguna berbeda.
                    if (
                        $item->id_penyetuju_dua &&
                        (int) $item->id_penyetuju_dua === (int) $idUser
                    ) {
                        throw ValidationException::withMessages([
                            'persetujuan' => 'Penyetuju pertama dan kedua harus merupakan pengguna yang berbeda.',
                        ]);
                    }

                    $item->id_penyetuju_satu = $idUser;
                    $item->waktu_penyetujuan_satu = $waktuSekarang;
                } elseif ($persetujuanKedua) {

                    if (!$item->id_penyetuju_satu) {
                        throw ValidationException::withMessages([
                            'persetujuan' => 'Persetujuan Bendahara tahap pertama harus dilakukan sebelum persetujuan Ketua.',
                        ]);
                    }

                    if ($item->id_penyetuju_dua) {
                        throw ValidationException::withMessages([
                            'persetujuan' => 'Persetujuan Ketua sudah dilakukan.',
                        ]);
                    }

                    // Ketua hanya dapat menyetujui setelah tahap Bendahara selesai.
                    if (
                        $item->id_penyetuju_satu &&
                        (int) $item->id_penyetuju_satu === (int) $idUser
                    ) {
                        throw ValidationException::withMessages([
                            'persetujuan' => 'Penyetuju pertama dan kedua harus merupakan pengguna yang berbeda.',
                        ]);
                    }

                    $jumlahDisetujui = $validated['jumlah_pokok_disetujui']
                        ?? $item->jumlah_pokok_pengajuan;

                    $tenorDisetujui = $validated['tenor_bulan_disetujui']
                        ?? $item->tenor_bulan_diajukan;

                    /*
         * Nominal yang disetujui tidak boleh melebihi pengajuan.
         */
                    $melebihiPengajuan = DB::table('pinjaman')
                        ->where('id_pinjaman', $id_pinjaman)
                        ->whereRaw(
                            'jumlah_pokok_pengajuan < ?',
                            [$jumlahDisetujui]
                        )
                        ->exists();

                    if ($melebihiPengajuan) {
                        throw ValidationException::withMessages([
                            'jumlah_pokok_disetujui' => 'Nominal persetujuan tidak boleh melebihi nominal pengajuan.',
                        ]);
                    }

                    if ((int) $tenorDisetujui > (int) $item->tenor_bulan_diajukan) {
                        throw ValidationException::withMessages([
                            'tenor_bulan_disetujui' => 'Tenor yang disetujui tidak boleh melebihi tenor yang diajukan.',
                        ]);
                    }

                    $this->validasiJenisPinjaman(
                        $item->id_jenis_pinjaman,
                        $jumlahDisetujui
                    );

                    $item->id_penyetuju_dua = $idUser;
                    $item->waktu_penyetujuan_dua = $waktuSekarang;

                    $item->jumlah_pokok_disetujui = $jumlahDisetujui;
                    $item->tenor_bulan_disetujui = $tenorDisetujui;
                } else {
                    throw ValidationException::withMessages([
                        'persetujuan' => 'Tahapan persetujuan tidak sesuai dengan hak akses pengguna.',
                    ]);
                }

                /*
     * Status berubah setelah kedua persetujuan terpenuhi secara berurutan.
     */
                if (
                    $item->id_penyetuju_satu &&
                    $item->id_penyetuju_dua
                ) {
                    $item->status = 'disetujui';
                    $item->disetujui_pada = $waktuSekarang;
                }

                $item->diubah_oleh = $idUser;
                $item->save();

                return $item->fresh();
            });

            $message = $item->status === 'disetujui'
                ? 'Pinjaman berhasil disetujui oleh kedua penyetuju.'
                : 'Persetujuan pertama berhasil dicatat. Menunggu persetujuan Ketua.';

            return $this->success($message, $item);
        } catch (ValidationException $e) {
            return $this->failure('Proses persetujuan gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memproses persetujuan pinjaman.', $e);
        }
    }

    /**
     * Menolak pengajuan pinjaman.
     *
     * Penolakan tidak menghapus data pengajuan.
     * Hanya Ketua atau Admin yang dapat menolak.
     */
    public function tolak(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$user || !in_array($role, ['admin', 'ketua'], true)) {
                return $this->failure(
                    'Anda tidak memiliki akses untuk menolak pinjaman.',
                    null,
                    403
                );
            }

            $item = DB::transaction(function () use ($id_pinjaman, $user) {
                $item = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($id_pinjaman);

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                if ($item->status !== 'diajukan') {
                    throw ValidationException::withMessages([
                        'status' => 'Hanya pengajuan yang belum disetujui yang dapat ditolak.',
                    ]);
                }

                $item->status = 'ditolak';
                $item->diubah_oleh = $user->getAuthIdentifier();
                $item->save();

                return $item->fresh();
            });

            return $this->success('Pengajuan pinjaman berhasil ditolak.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Proses penolakan gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menolak pengajuan pinjaman.', $e);
        }
    }

    /**
     * Membatalkan pengajuan pinjaman.
     *
     * Anggota hanya dapat membatalkan pinjamannya sendiri.
     * Pengurus operasional dapat membatalkan pengajuan.
     * Pembatalan hanya sebelum pencairan.
     */
    public function batal(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$user) {
                return $this->failure('Pengguna belum terautentikasi.', null, 401);
            }

            $item = DB::transaction(function () use (
                $id_pinjaman,
                $user,
                $role
            ) {
                $item = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($id_pinjaman);

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                $isPemilik = (int) $item->id_anggota ===
                    (int) $this->getIdAnggota($user);

                if (!$isPemilik && !$this->isPetugas($role)) {
                    throw ValidationException::withMessages([
                        'akses' => 'Anda tidak memiliki akses untuk membatalkan pinjaman ini.',
                    ]);
                }

                if (!in_array($item->status, ['diajukan', 'disetujui'], true)) {
                    throw ValidationException::withMessages([
                        'status' => 'Pinjaman hanya dapat dibatalkan sebelum pencairan.',
                    ]);
                }

                /*
                 * Pencairan tidak boleh sudah tercatat.
                 * Pencairan yang pernah dibuat harus diselesaikan/
                 * dibatalkan melalui proses pencairannya sendiri.
                 */
                $sudahAdaPencairan = DB::table('pencairan_pinjaman')
                    ->where('id_pinjaman', $id_pinjaman)
                    ->exists();

                if ($item->dicairkan_pada || $sudahAdaPencairan) {
                    throw ValidationException::withMessages([
                        'pencairan' => 'Pinjaman sudah memasuki proses pencairan dan tidak dapat dibatalkan melalui pengajuan.',
                    ]);
                }

                $item->status = 'dibatalkan';
                $item->diubah_oleh = $user->getAuthIdentifier();
                $item->save();

                return $item->fresh();
            });

            return $this->success('Pengajuan pinjaman berhasil dibatalkan.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Proses pembatalan gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal membatalkan pengajuan pinjaman.', $e);
        }
    }

    /**
     * Menghapus pengajuan yang benar-benar belum memiliki riwayat.
     *
     * Penggunaan normal tetap disarankan melalui method batal().
     */
    public function destroy(Request $request, int $id_pinjaman): JsonResponse
    {
        try {
            $user = $request->user('api');
            $role = $this->getRole($user);

            if (!$user || $role !== 'admin') {
                return $this->failure(
                    'Hanya Admin yang dapat menghapus data pengajuan.',
                    null,
                    403
                );
            }

            DB::transaction(function () use ($id_pinjaman) {
                $item = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($id_pinjaman);

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                if ($item->status !== 'diajukan') {
                    throw ValidationException::withMessages([
                        'status' => 'Hanya pengajuan yang belum diproses yang dapat dihapus.',
                    ]);
                }

                $memilikiRiwayat =
                    DB::table('pencairan_pinjaman')
                    ->where('id_pinjaman', $id_pinjaman)
                    ->exists()
                    ||
                    DB::table('periode_pinjaman')
                    ->where('id_pinjaman', $id_pinjaman)
                    ->exists()
                    ||
                    DB::table('pembayaran_pinjaman')
                    ->where('id_pinjaman', $id_pinjaman)
                    ->exists();

                if ($memilikiRiwayat) {
                    throw ValidationException::withMessages([
                        'riwayat' => 'Data pinjaman memiliki riwayat transaksi dan tidak dapat dihapus.',
                    ]);
                }

                $item->delete();
            });

            return $this->success(
                'Data pengajuan pinjaman berhasil dihapus.',
                ['id_pinjaman' => $id_pinjaman]
            );
        } catch (ValidationException $e) {
            return $this->failure('Proses penghapusan gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus pengajuan pinjaman.', $e);
        }
    }

    /**
     * ============================================================
     * PRIVATE METHODS
     * ============================================================
     */

    /**
     * Membuat pengajuan pinjaman dalam DB transaction.
     */
    private function buatPengajuan(
        int $idAnggota,
        array $validated,
        int $idUser
    ): Pinjaman {
        return DB::transaction(function () use (
            $idAnggota,
            $validated,
            $idUser
        ) {
            /*
             * Mengunci baris anggota untuk mengurangi risiko
             * dua pengajuan aktif dibuat secara bersamaan.
             */
            $anggota = DB::table('anggota')
                ->where('id_anggota', $idAnggota)
                ->lockForUpdate()
                ->first();

            if (!$anggota) {
                throw ValidationException::withMessages([
                    'id_anggota' => 'Data anggota tidak ditemukan.',
                ]);
            }

            if ($anggota->status_keanggotaan !== 'aktif') {
                throw ValidationException::withMessages([
                    'id_anggota' => 'Hanya anggota aktif yang dapat mengajukan pinjaman.',
                ]);
            }

            $this->pastikanTidakAdaPinjamanBerjalan($idAnggota);

            $this->validasiJenisPinjaman(
                $validated['id_jenis_pinjaman'],
                $validated['jumlah_pokok_pengajuan']
            );

            $item = Pinjaman::query()->create([
                'id_anggota' => $idAnggota,
                'id_jenis_pinjaman' => $validated['id_jenis_pinjaman'],
                'nomor_pengajuan' => $this->buatNomorPengajuan(),
                'skema_pembayaran' => $validated['skema_pembayaran'],
                'jumlah_pokok_pengajuan' => $validated['jumlah_pokok_pengajuan'],
                'tenor_bulan_diajukan' => $validated['tenor_bulan_diajukan'],

                'tujuan' => $validated['tujuan'] ?? null,

                'status' => 'diajukan',

                /*
                 * Belum menjadi kewajiban aktif karena uang
                 * belum dicairkan kepada anggota.
                 */
                'total_kewajiban' => 0,
                'sisa_pinjaman' => 0,

                'diubah_oleh' => $idUser,
                'tanggal_pengajuan' => now()->toDateString(),
                'diajukan_pada' => now(),
            ]);

            return $item->fresh([
                'anggota',
                'jenisPinjaman',
            ]);
        });
    }

    /**
     * Memastikan anggota belum mempunyai pengajuan/pinjaman berjalan.
     */
    private function pastikanTidakAdaPinjamanBerjalan(int $idAnggota): void
    {
        $adaPinjaman = Pinjaman::query()
            ->where('id_anggota', $idAnggota)
            ->whereNotIn('status', [
                'lunas',
                'ditolak',
                'dibatalkan',
            ])
            ->exists();

        if ($adaPinjaman) {
            throw ValidationException::withMessages([
                'id_anggota' => 'Anggota masih memiliki pengajuan atau pinjaman yang belum selesai.',
            ]);
        }
    }

    /**
     * Memeriksa status jenis pinjaman dan batas nominal.
     */
    private function validasiJenisPinjaman(
        int $idJenisPinjaman,
        mixed $jumlahPokok
    ): void {
        $jenisPinjaman = DB::table('jenis_pinjaman')
            ->where('id_jenis_pinjaman', $idJenisPinjaman)
            ->first();

        if (!$jenisPinjaman) {
            throw ValidationException::withMessages([
                'id_jenis_pinjaman' => 'Jenis pinjaman tidak ditemukan.',
            ]);
        }

        if ($jenisPinjaman->status !== 'aktif') {
            throw ValidationException::withMessages([
                'id_jenis_pinjaman' => 'Jenis pinjaman sedang tidak aktif.',
            ]);
        }

        $sesuaiBatas = DB::table('jenis_pinjaman')
            ->where('id_jenis_pinjaman', $idJenisPinjaman)
            ->where('minimal_pinjaman', '<=', $jumlahPokok)
            ->where('maksimal_pinjaman', '>=', $jumlahPokok)
            ->exists();

        if (!$sesuaiBatas) {
            throw ValidationException::withMessages([
                'jumlah_pokok_pengajuan' => 'Nominal pinjaman berada di luar batas minimal dan maksimal jenis pinjaman.',
            ]);
        }
    }

    /**
     * Membuat nomor pengajuan secara otomatis.
     */
    private function buatNomorPengajuan(): string
    {
        do {
            $nomor = 'PJM-' . now()->format('Ymd') . '-' .
                strtoupper(Str::random(6));

            $sudahAda = Pinjaman::query()
                ->where('nomor_pengajuan', $nomor)
                ->exists();
        } while ($sudahAda);

        return $nomor;
    }

    /**
     * Mengambil role pengguna.
     * Mengikuti pola role/id_peran pada controller sebelumnya.
     */
    private function getRole($user): string
    {
        if (!$user) {
            return '';
        }

        $role = $user->getAttribute('role');

        if (!is_string($role) || trim($role) === '') {
            $roleId = $user->getAttribute('id_peran');

            $role = $roleId
                ? DB::table('peran')
                ->where('id_peran', $roleId)
                ->value('nama')
                : null;
        }

        return is_string($role)
            ? strtolower(trim($role))
            : '';
    }

    /**
     * Mengambil id anggota berdasarkan relasi pengguna.
     */
    private function getIdAnggota($user): ?int
    {
        if (!$user) {
            return null;
        }

        $anggota = $user->anggota;

        return $anggota
            ? (int) $anggota->id_anggota
            : null;
    }

    /**
     * Role yang dapat melihat seluruh data pinjaman.
     */
    private function isPengelola(string $role): bool
    {
        return in_array($role, [
            'admin',
            'ketua',
            'bendahara',
            'sekretaris',
            'pengawas',
        ], true);
    }

    /**
     * Role operasional yang boleh membuat/memproses pengajuan.
     * Pengawas hanya memiliki akses pemantauan.
     */
    private function isPetugas(string $role): bool
    {
        return in_array($role, [
            'admin',
            'ketua',
            'bendahara',
            'sekretaris',
        ], true);
    }
}
