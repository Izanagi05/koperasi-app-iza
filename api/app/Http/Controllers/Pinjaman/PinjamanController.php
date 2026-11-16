<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\Pinjaman\Pinjaman;
use App\Services\AuditLogService;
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

            if (
                !$this->isPengelola($role) &&
                (int) $item->id_anggota !== (int) $this->getIdAnggota($user)
            ) {
                return $this->failure(
                    'Anda tidak memiliki akses untuk melihat pinjaman ini.',
                    null,
                    403
                );
            }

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
                'status' => ['sometimes', 'string', Rule::in(['diajukan', 'macet'])],
            ]);

            $item = DB::transaction(function () use (
                $id_pinjaman,
                $validated,
                $user,
                $role,
                $request
            ) {
                $item = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($id_pinjaman);

                if (!$item) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                // Transisi khusus ke status 'macet' oleh pengurus (Iterasi 5.4)
                if (isset($validated['status']) && $validated['status'] === 'macet') {
                    if (!in_array($role, ['admin', 'ketua', 'bendahara'], true)) {
                        throw ValidationException::withMessages([
                            'akses' => 'Hanya Admin, Ketua, atau Bendahara yang berhak menetapkan status pinjaman macet.',
                        ]);
                    }
                    if ($item->status !== 'aktif') {
                        throw ValidationException::withMessages([
                            'status' => 'Hanya pinjaman berstatus aktif yang dapat ditetapkan menjadi macet.',
                        ]);
                    }
                    $statusLama = $item->status;
                    $item->status = 'macet';
                    $item->diubah_oleh = $user->getAuthIdentifier();
                    $item->save();

                    AuditLogService::record(
                        'PINJAMAN_MACET',
                        'pinjaman',
                        'pinjaman',
                        $item->id_pinjaman,
                        "Pinjaman #{$item->nomor_pengajuan} ditetapkan berstatus macet.",
                        ['status' => $statusLama],
                        ['status' => 'macet'],
                        $user,
                        $request
                    );

                    return $item->fresh([
                        'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                        'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                        'periode',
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

                return $item->fresh([
                    'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                    'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                    'periode',
                ]);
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
     * Persetujuan wajib dilakukan oleh dua pihak berwenang berbeda (Bendahara & Ketua, atau Admin + salah satu).
     * Urutan persetujuan fleksibel (tidak harus berurutan Bendahara dahulu baru Ketua, atau sebaliknya),
     * status pinjaman otomatis berubah menjadi 'disetujui' setelah kedua persetujuan terpenuhi.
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

                // Cegah pengguna yang sama menyetujui dua kali pada pinjaman yang sama
                if (
                    ($item->id_penyetuju_satu && (int) $item->id_penyetuju_satu === (int) $idUser) ||
                    ($item->id_penyetuju_dua && (int) $item->id_penyetuju_dua === (int) $idUser)
                ) {
                    throw ValidationException::withMessages([
                        'persetujuan' => 'Anda sudah memberikan persetujuan pada pinjaman ini. Penyetuju kedua harus merupakan pengguna yang berbeda.',
                    ]);
                }

                /*
                 * Penentuan slot persetujuan:
                 * - Tidak harus berurutan: Bendahara maupun Ketua dapat menyetujui lebih dahulu.
                 * - Bendahara memprioritaskan slot 1 (atau slot 2 jika slot 1 sudah terisi oleh pengguna lain).
                 * - Ketua memprioritaskan slot 2 (atau slot 1 jika slot 2 sudah terisi oleh pengguna lain).
                 * - Admin dapat mengisi slot mana pun yang masih kosong.
                 */
                $slot = null;
                if ($role === 'bendahara') {
                    if (!$item->id_penyetuju_satu) {
                        $slot = 1;
                    } elseif (!$item->id_penyetuju_dua) {
                        $slot = 2;
                    }
                } elseif ($role === 'ketua') {
                    if (!$item->id_penyetuju_dua) {
                        $slot = 2;
                    } elseif (!$item->id_penyetuju_satu) {
                        $slot = 1;
                    }
                } else { // admin
                    if (!$item->id_penyetuju_satu) {
                        $slot = 1;
                    } elseif (!$item->id_penyetuju_dua) {
                        $slot = 2;
                    }
                }

                if ($slot === 1) {
                    $item->id_penyetuju_satu = $idUser;
                    $item->waktu_penyetujuan_satu = $waktuSekarang;
                } elseif ($slot === 2) {
                    $item->id_penyetuju_dua = $idUser;
                    $item->waktu_penyetujuan_dua = $waktuSekarang;
                } else {
                    throw ValidationException::withMessages([
                        'persetujuan' => 'Pinjaman sudah disetujui oleh kedua penyetuju.',
                    ]);
                }

                // Nominal dan tenor yang disetujui
                $jumlahDisetujui = $validated['jumlah_pokok_disetujui']
                    ?? $item->jumlah_pokok_disetujui
                    ?? $item->jumlah_pokok_pengajuan;

                $tenorDisetujui = $validated['tenor_bulan_disetujui']
                    ?? $item->tenor_bulan_disetujui
                    ?? $item->tenor_bulan_diajukan;

                /*
                 * Nominal & tenor yang disetujui tidak boleh melebihi pengajuan
                 */
                if ((float) $jumlahDisetujui > (float) $item->jumlah_pokok_pengajuan) {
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

                $item->jumlah_pokok_disetujui = $jumlahDisetujui;
                $item->tenor_bulan_disetujui = $tenorDisetujui;

                /*
                 * Status berubah menjadi 'disetujui' setelah kedua persetujuan terpenuhi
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

                return $item->fresh([
                    'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                    'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                    'periode',
                ]);
            });

            $message = $item->status === 'disetujui'
                ? 'Pinjaman berhasil disetujui oleh kedua penyetuju.'
                : 'Persetujuan berhasil dicatat. Menunggu persetujuan lainnya.';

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

                return $item->fresh([
                    'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                    'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                    'periode',
                ]);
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

                return $item->fresh([
                    'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                    'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                    'periode',
                ]);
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

            if (!$user || !in_array($role, ['admin', 'ketua'], true)) {
                return $this->failure(
                    'Hanya Admin atau Ketua yang dapat menghapus data pengajuan.',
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

            // Validasi Level Akses >= 2 (Simpanan Pokok terverifikasi memenuhi syarat pinjaman - BUG-023 / Iterasi 3.6)
            $anggotaModel = Anggota::find($idAnggota);
            if ($anggotaModel && (int) $anggotaModel->level_akses < 2) {
                throw ValidationException::withMessages([
                    'id_anggota' => 'Syarat pengajuan pinjaman mengharuskan anggota minimal berada pada Level 2 (Simpanan Pokok terverifikasi minimal Rp 500.000).',
                ]);
            }

            $this->pastikanTidakAdaPinjamanBerjalan($idAnggota);

            $this->validasiJenisPinjaman(
                $validated['id_jenis_pinjaman'],
                $validated['jumlah_pokok_pengajuan'],
                (int) $validated['tenor_bulan_diajukan']
            );

            $pinjamanData = [
                'id_anggota' => $idAnggota,
                'id_jenis_pinjaman' => $validated['id_jenis_pinjaman'],
                'nomor_pengajuan' => $this->buatNomorPengajuan(),
                'skema_pembayaran' => $validated['skema_pembayaran'],
                'jumlah_pokok_pengajuan' => $validated['jumlah_pokok_pengajuan'],
                'tenor_bulan_diajukan' => $validated['tenor_bulan_diajukan'],
                'tujuan' => $validated['tujuan'] ?? null,
                'status' => 'diajukan',
                'total_kewajiban' => 0,
                'sisa_pinjaman' => 0,
                'diubah_oleh' => $idUser,
                'tanggal_pengajuan' => now()->toDateString(),
                'diajukan_pada' => now(),
            ];

            try {
                $item = Pinjaman::query()->create($pinjamanData);
            } catch (\Illuminate\Database\QueryException $e) {
                if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'pinjaman_pkey')) {
                    \App\Services\NomorUnikService::syncSequence('pinjaman', 'id_pinjaman');
                    $item = Pinjaman::query()->create($pinjamanData);
                } else {
                    throw $e;
                }
            }

            return $item->fresh([
                'anggota:id_anggota,nomor_anggota,nama_lengkap,status_keanggotaan',
                'jenisPinjaman:id_jenis_pinjaman,nama,minimal_pinjaman,maksimal_pinjaman,biaya_administrasi,periode_biaya_bulan',
                'periode',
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
     * Memeriksa status jenis pinjaman, batas nominal, dan batas tenor.
     */
    private function validasiJenisPinjaman(
        int $idJenisPinjaman,
        mixed $jumlahPokok,
        ?int $tenorBulan = null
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

        if ($tenorBulan !== null) {
            $minTenor = (int) ($jenisPinjaman->minimal_tenor ?? 1);
            $maxTenor = (int) ($jenisPinjaman->maksimal_tenor ?? 60);
            if ($tenorBulan < $minTenor || $tenorBulan > $maxTenor) {
                throw ValidationException::withMessages([
                    'tenor_bulan_diajukan' => "Tenor pinjaman harus berada di antara {$minTenor} sampai {$maxTenor} bulan.",
                ]);
            }
        }
    }

    /**
     * GET /api/persetujuan-pinjaman
     * Mengembalikan langkah persetujuan (PinjamanApprovalStep[]) atau riwayat persetujuan (PinjamanApprovalRecord[])
     * dari kolom pinjaman.id_penyetuju_satu dan id_penyetuju_dua tanpa membuat tabel baru.
     */
    public function persetujuanPinjaman(Request $request): JsonResponse
    {
        try {
            if ($request->filled('pinjaman_id')) {
                $pinjamanId = (int) $request->query('pinjaman_id');
                $pinjaman = Pinjaman::find($pinjamanId);
                if (!$pinjaman) {
                    return $this->success('Riwayat persetujuan pinjaman berhasil diambil.', []);
                }

                $records = [
                    [
                        'id' => $pinjaman->id_pinjaman . '-1',
                        'loanId' => (string) $pinjaman->id_pinjaman,
                        'approvalStepId' => 'step-1',
                        'approverId' => $pinjaman->id_penyetuju_satu ? (string) $pinjaman->id_penyetuju_satu : null,
                        'decision' => $pinjaman->id_penyetuju_satu ? 'APPROVED' : ($pinjaman->status === 'ditolak' ? 'REJECTED' : 'PENDING'),
                        'notes' => $pinjaman->id_penyetuju_satu ? 'Disetujui Tahap 1 (Bendahara/Pengurus)' : null,
                        'decidedAt' => $pinjaman->waktu_penyetujuan_satu ? (string) $pinjaman->waktu_penyetujuan_satu : null,
                    ],
                    [
                        'id' => $pinjaman->id_pinjaman . '-2',
                        'loanId' => (string) $pinjaman->id_pinjaman,
                        'approvalStepId' => 'step-2',
                        'approverId' => $pinjaman->id_penyetuju_dua ? (string) $pinjaman->id_penyetuju_dua : null,
                        'decision' => $pinjaman->id_penyetuju_dua ? 'APPROVED' : ($pinjaman->status === 'ditolak' ? 'REJECTED' : 'PENDING'),
                        'notes' => $pinjaman->id_penyetuju_dua ? 'Disetujui Tahap 2 (Ketua/Admin)' : null,
                        'decidedAt' => $pinjaman->waktu_penyetujuan_dua ? (string) $pinjaman->waktu_penyetujuan_dua : null,
                    ],
                ];

                return $this->success('Riwayat persetujuan pinjaman berhasil diambil.', $records);
            }

            $productId = (string) ($request->query('jenis_pinjaman') ?? '1');
            $steps = [
                [
                    'id' => 'step-1',
                    'loanProductId' => $productId,
                    'order' => 1,
                    'approverRoleId' => (string) \App\Models\Sistem\Peran::idByName('bendahara', 5),
                    'stageName' => 'Verifikasi & Persetujuan Bendahara',
                    'approvalRequired' => true,
                    'effectiveFrom' => '2024-01-01',
                    'effectiveUntil' => null,
                    'isActive' => true,
                ],
                [
                    'id' => 'step-2',
                    'loanProductId' => $productId,
                    'order' => 2,
                    'approverRoleId' => (string) \App\Models\Sistem\Peran::idByName('ketua', 4),
                    'stageName' => 'Otorisasi Akhir Ketua / Admin',
                    'approvalRequired' => true,
                    'effectiveFrom' => '2024-01-01',
                    'effectiveUntil' => null,
                    'isActive' => true,
                ],
            ];

            return $this->success('Alur persetujuan pinjaman berhasil diambil.', $steps);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data persetujuan pinjaman.', $e);
        }
    }

    /**
     * Membuat nomor pengajuan secara otomatis.
     */
    private function buatNomorPengajuan(): string
    {
        return \App\Services\NomorUnikService::generateNomorPengajuanPinjaman();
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
