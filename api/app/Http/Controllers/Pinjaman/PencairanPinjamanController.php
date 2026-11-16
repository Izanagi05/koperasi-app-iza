<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\Pinjaman;
use App\Models\Pinjaman\PencairanPinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Throwable;

class PencairanPinjamanController extends Controller
{
    /**
     * Mengambil data pencairan pinjaman.
     * Pengurus dapat melihat seluruh pencairan.
     * Anggota hanya dapat melihat pencairan pinjamannya sendiri.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $user = $request->user('api');

            if (!$user) {
                return $this->failure('Pengguna belum terautentikasi.', null, 401);
            }

            $role = $this->getRole($user);

            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

            $query = PencairanPinjaman::query();

            if (!$this->isPengelola($role)) {
                $idAnggota = $this->getIdAnggota($user);

                if (!$idAnggota || $role !== 'anggota') {
                    return $this->failure(
                        'Anda tidak memiliki akses untuk melihat data pencairan.',
                        null,
                        403
                    );
                }

                $query->whereIn(
                    'id_pinjaman',
                    Pinjaman::query()
                        ->select('id_pinjaman')
                        ->where('id_anggota', $idAnggota)
                );
            }

            $items = $query
                ->orderBy('id_pencairan', 'desc')
                ->paginate($perPage);

            return $this->success(
                'Data pencairan pinjaman berhasil diambil.',
                $items
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal mengambil data pencairan pinjaman.',
                $e
            );
        }
    }

    /**
     * Memproses pencairan pinjaman.
     *
     * Hanya Admin dan Bendahara yang dapat mencairkan dana.
     *
     * Proses:
     * 1. Memastikan pinjaman sudah disetujui dua penyetuju.
     * 2. Memastikan belum pernah dicairkan.
     * 3. Mencatat pencairan.
     * 4. Membuat periode pinjaman pertama.
     * 5. Membuat angsuran berdasarkan skema pembayaran.
     * 6. Mengubah status pinjaman menjadi aktif.
     */
    public function store(Request $request): JsonResponse
    {
        try {
            $user = $request->user('api');

            if (!$user) {
                return $this->failure(
                    'Pengguna belum terautentikasi.',
                    null,
                    401
                );
            }

            $role = $this->getRole($user);

            if (!in_array($role, ['admin','ketua', 'bendahara'], true)) {
                return $this->failure(
                    'Anda tidak memiliki akses untuk memproses pencairan pinjaman.',
                    null,
                    403
                );
            }

            $validated = $request->validate([
                'id_pinjaman' => [
                    'required',
                    'integer',
                    'exists:pinjaman,id_pinjaman',
                ],
                'nominal' => [
                    'required',
                    'numeric',
                    'min:0.01',
                ],
                // 'tanggal_pencairan' => [
                //     'required',
                //     'date',
                // ],
                'metode_pembayaran' => [
                    'required',
                    'string',
                    'max:50',
                ],
                // 'tenor' => [
                //     'nullable',
                //     'integer',
                //     'min:1',
                // ],
                'nomor_referensi' => [
                    'nullable',
                    'string',
                    'max:255',
                ],
                'catatan' => [
                    'nullable',
                    'string',
                ],
            ]);
            $validated['tanggal_pencairan'] = now()->toDateString();
            $item = DB::transaction(function () use (
                $validated,
                $user
            ) {
                /*
                 * Mengunci data pinjaman agar tidak terjadi
                 * pencairan ganda secara bersamaan.
                 */
                $pinjaman = Pinjaman::query()
                    ->lockForUpdate()
                    ->find($validated['id_pinjaman']);

                if (!$pinjaman) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => 'Data pinjaman tidak ditemukan.',
                    ]);
                }

                /*
                 * Pencairan hanya dapat dilakukan setelah
                 * kedua persetujuan terpenuhi.
                 */
                if ($pinjaman->status !== 'disetujui') {
                    throw ValidationException::withMessages([
                        'status' => 'Hanya pinjaman yang sudah disetujui kedua penyetuju yang dapat dicairkan.',
                    ]);
                }

                if (
                    !$pinjaman->id_penyetuju_satu ||
                    !$pinjaman->id_penyetuju_dua ||
                    !$pinjaman->jumlah_pokok_disetujui ||
                    !$pinjaman->tenor_bulan_disetujui
                ) {
                    throw ValidationException::withMessages([
                        'persetujuan' => 'Data persetujuan, nominal, atau tenor pinjaman belum lengkap.',
                    ]);
                }

                /*
                 * Memastikan pinjaman belum pernah dicairkan.
                 */
                $sudahAdaPencairan = PencairanPinjaman::query()
                    ->where('id_pinjaman', $pinjaman->id_pinjaman)
                    ->lockForUpdate()
                    ->exists();

                if ($sudahAdaPencairan || $pinjaman->dicairkan_pada) {
                    throw ValidationException::withMessages([
                        'pencairan' => 'Pinjaman ini sudah pernah dicairkan.',
                    ]);
                }

                /*
                 * Nominal pencairan wajib sama dengan
                 * nominal pokok yang sudah disetujui Ketua.
                 */
                $nominalDisetujui = number_format(
                    (float) $pinjaman->jumlah_pokok_disetujui,
                    2,
                    '.',
                    ''
                );

                $nominalDiajukan = number_format(
                    (float) $validated['nominal'],
                    2,
                    '.',
                    ''
                );

                if ($nominalDisetujui !== $nominalDiajukan) {
                    throw ValidationException::withMessages([
                        'nominal' => 'Nominal pencairan harus sama dengan nominal pokok yang telah disetujui.',
                    ]);
                }

                /*
                 * Mengambil pengaturan jenis pinjaman.
                 */
                $jenisPinjaman = DB::table('jenis_pinjaman')
                    ->where('id_jenis_pinjaman', $pinjaman->id_jenis_pinjaman)
                    ->first();

                if (!$jenisPinjaman) {
                    throw ValidationException::withMessages([
                        'id_jenis_pinjaman' => 'Jenis pinjaman tidak ditemukan.',
                    ]);
                }

                $nominal = $nominalDisetujui;

                $tenorDisetujui = (int) $pinjaman->tenor_bulan_disetujui;

                $periodeBiayaBulan = (int) $jenisPinjaman->periode_biaya_bulan;

                if ($periodeBiayaBulan < 1 || $tenorDisetujui < 1) {
                    throw ValidationException::withMessages([
                        'periode' => 'Periode biaya atau tenor pinjaman tidak valid.',
                    ]);
                }

                /*
                 * Periode pertama mengikuti durasi periode biaya,
                 * tetapi tidak melebihi tenor yang disetujui.
                 *
                 * Contoh:
                 * periode_biaya_bulan = 3
                 * tenor_bulan_disetujui = 3
                 * Maka periode pertama berlangsung selama 3 bulan.
                */
                // $durasiPeriode = min(
                //     $periodeBiayaBulan,
                //     $tenorDisetujui
                //     );
                //     echo 'durasi  : '.$durasiPeriode;
$durasiPeriode = $tenorDisetujui;
                $tanggalMulai = Carbon::parse(
                    $validated['tanggal_pencairan']
                );

                $tanggalSelesai = $tanggalMulai
                    ->copy()
                    ->addMonthsNoOverflow($durasiPeriode)
                    ->endOfMonth();

                /*
                 * Membuat data pencairan.
                 *
                 * Status berhasil karena method ini dipanggil
                 * setelah dana benar-benar diserahkan/ditransfer.
                 *
                 * diproses_oleh diambil dari pengguna login.
                 */
                $pencairanData = [
                    'id_pinjaman' => $pinjaman->id_pinjaman,
                    'nominal' => $nominal,
                    'tanggal_pencairan' => $tanggalMulai->toDateString(),
                    'metode_pembayaran' => $validated['metode_pembayaran'],
                    'nomor_referensi' => !empty($validated['nomor_referensi'])
                        ? $validated['nomor_referensi']
                        : \App\Services\NomorUnikService::generateNomorPencairanPinjaman(),
                    'status' => 'berhasil',
                    'id_transaksi_keuangan' => null,
                    'diproses_oleh' => $user->getAuthIdentifier(),
                    'catatan' => $validated['catatan'] ?? null,
                ];

                try {
                    $pencairan = PencairanPinjaman::query()->create($pencairanData);
                } catch (\Illuminate\Database\QueryException $e) {
                    if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'pencairan_pinjaman_pkey')) {
                        \App\Services\NomorUnikService::syncSequence('pencairan_pinjaman', 'id_pencairan');
                        $pencairan = PencairanPinjaman::query()->create($pencairanData);
                    } else {
                        throw $e;
                    }
                }

                // Integrasi otomatis pencatatan pengeluaran kas di transaksi_keuangan
                \App\Services\KeuanganService::recordPencairanPinjaman($pencairan, (int) $user->getAuthIdentifier());

                /*
                 * Membuat periode pertama.
                 *
                 * Periode pertama gratis administrasi
                 * sesuai aturan bisnis yang telah dibahas.
                 *
                 * Biaya administrasi baru dikenakan
                 * ketika pinjaman memasuki periode perpanjangan.
                 */
                $periodeData = [
                    'id_pinjaman' => $pinjaman->id_pinjaman,
                    'nomor_periode' => 1,
                    'tanggal_mulai' => $tanggalMulai->toDateString(),
                    'tanggal_selesai' => $tanggalSelesai->toDateString(),
                    'saldo_awal' => $nominal,
                    'biaya_administrasi' => 0,
                    'status_biaya' => 'gratis',
                    'saldo_akhir' => null,
                    'status' => 'berjalan',
                    'created_at' => now(),
                    'updated_at' => now(),
                ];

                try {
                    $idPeriode = DB::table('periode_pinjaman')->insertGetId($periodeData, 'id_periode_pinjaman');
                } catch (\Illuminate\Database\QueryException $e) {
                    if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'periode_pinjaman_pkey')) {
                        \App\Services\NomorUnikService::syncSequence('periode_pinjaman', 'id_periode_pinjaman');
                        $idPeriode = DB::table('periode_pinjaman')->insertGetId($periodeData, 'id_periode_pinjaman');
                    } else {
                        throw $e;
                    }
                }

                /*
                 * Menentukan nomor angsuran berikutnya.
                 * Biasanya periode pertama dimulai dari nomor 1.
                 *
                 * Nomor angsuran berikutnya tetap berurutan
                 * ketika periode baru dibuat.
                 */
                $nomorAngsuranTerakhir = DB::table('angsuran_pinjaman')
                    ->join(
                        'periode_pinjaman',
                        'angsuran_pinjaman.id_periode_pinjaman',
                        '=',
                        'periode_pinjaman.id_periode_pinjaman'
                    )
                    ->where('periode_pinjaman.id_pinjaman', $pinjaman->id_pinjaman)
                    ->max('angsuran_pinjaman.nomor_angsuran');

                $nomorAngsuranBerikutnya = ((int) $nomorAngsuranTerakhir) + 1;

                /*
                 * Menentukan jumlah baris angsuran.
                 *
                 * TETAP:
                 * Satu angsuran untuk setiap bulan periode.
                 *
                 * BEBAS:
                 * Satu angsuran untuk seluruh pokok pinjaman.
                 */
                $jumlahAngsuran = $pinjaman->skema_pembayaran === 'tetap'
                    ? $durasiPeriode
                    : 1;

                /*
                 * Mengubah nominal menjadi satuan sen agar
                 * pembagian angsuran tidak kehilangan pecahan rupiah.
                 */
                $nominalSen = (int) round(
                    (float) $nominal * 100
                );

                $pokokPerAngsuran = intdiv(
                    $nominalSen,
                    $jumlahAngsuran
                );

                $sisaPembagian = $nominalSen -
                    ($pokokPerAngsuran * $jumlahAngsuran);

                /*
                 * Format kembali satuan sen menjadi decimal.
                 */
                $formatNominal = function (int $sen): string {
                    return intdiv($sen, 100) . '.' .
                        str_pad(
                            (string) ($sen % 100),
                            2,
                            '0',
                            STR_PAD_LEFT
                        );
                };

                /*
                 * Membuat data angsuran.
                 *
                 * Jasa dan administrasi angsuran pertama = 0.
                 * Belum ada pembayaran ketika pinjaman dicairkan.
                 */
                for ($i = 1; $i <= $jumlahAngsuran; $i++) {

                    if ($pinjaman->skema_pembayaran === 'tetap') {

                        $pokokSen = $pokokPerAngsuran;

                        /*
                         * Selisih pembulatan dimasukkan
                         * ke angsuran terakhir.
                         */
                        if ($i === $jumlahAngsuran) {
                            $pokokSen += $sisaPembagian;
                        }

                        $tanggalJatuhTempo = $tanggalMulai
                            ->copy()
                            ->addMonthsNoOverflow($i)
                            ->endOfMonth();

                    } else {

                        /*
                         * Skema bebas:
                         * Seluruh pokok jatuh tempo pada
                         * akhir bulan periode.
                         */
                        $pokokSen = $nominalSen;

                        $tanggalJatuhTempo = $tanggalSelesai->copy();
                    }

                    $jumlahPokok = $formatNominal($pokokSen);

                    $jumlahJasa = '0.00';
                    $jumlahBiayaAdministrasi = '0.00';

                    $totalTagihan = $formatNominal(
                        $pokokSen
                    );

                    DB::table('angsuran_pinjaman')->insert([
                        'id_periode_pinjaman' => $idPeriode,
                        'nomor_angsuran' => $nomorAngsuranBerikutnya,
                        'tanggal_jatuh_tempo' => $tanggalJatuhTempo->toDateString(),
                        'jumlah_pokok' => $jumlahPokok,
                        'jumlah_jasa' => $jumlahJasa,
                        'jumlah_biaya_administrasi' => $jumlahBiayaAdministrasi,
                        'total_tagihan' => $totalTagihan,
                        'jumlah_dibayar' => 0,
                        'sisa_tagihan' => $totalTagihan,
                        'status' => 'belum_bayar',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    $nomorAngsuranBerikutnya++;
                }

                /*
                 * Mengaktifkan pinjaman setelah:
                 * - Data pencairan berhasil dibuat.
                 * - Periode pertama berhasil dibuat.
                 * - Angsuran berhasil dibuat.
                 */
                $pinjaman->status = 'aktif';

                $pinjaman->total_kewajiban = $nominal;
                $pinjaman->sisa_pinjaman = $nominal;

                $pinjaman->dicairkan_pada = $tanggalMulai;
                $pinjaman->diubah_oleh = $user->getAuthIdentifier();

                $pinjaman->save();

                return $pencairan->fresh();
            });

            return $this->success(
                'Pencairan pinjaman berhasil diproses. Periode pertama dan angsuran berhasil dibuat.',
                $item,
                201
            );

        } catch (ValidationException $e) {
            return $this->failure(
                'Proses pencairan gagal.',
                $e->errors(),
                422
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal memproses pencairan pinjaman.',
                $e
            );
        }
    }

    /**
     * Mengambil detail pencairan.
     *
     * Pengurus dapat melihat seluruh data.
     * Anggota hanya dapat melihat pencairan miliknya.
     */
    public function show(Request $request, int $id_pencairan): JsonResponse
    {
        try {
            $user = $request->user('api');

            if (!$user) {
                return $this->failure(
                    'Pengguna belum terautentikasi.',
                    null,
                    401
                );
            }

            $role = $this->getRole($user);

            $item = PencairanPinjaman::query()
                ->find($id_pencairan);

            if (!$item) {
                return $this->failure(
                    'Data pencairan pinjaman tidak ditemukan.',
                    null,
                    404
                );
            }

            if (!$this->isPengelola($role)) {

                $idAnggota = $this->getIdAnggota($user);

                $idPemilikPinjaman = DB::table('pinjaman')
                    ->where('id_pinjaman', $item->id_pinjaman)
                    ->value('id_anggota');

                if (
                    $role !== 'anggota' ||
                    !$idAnggota ||
                    (int) $idPemilikPinjaman !== $idAnggota
                ) {
                    return $this->failure(
                        'Anda tidak memiliki akses untuk melihat pencairan ini.',
                        null,
                        403
                    );
                }
            }

            return $this->success(
                'Detail pencairan pinjaman berhasil diambil.',
                $item
            );

        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal mengambil detail pencairan pinjaman.',
                $e
            );
        }
    }

    /**
     * Memperbarui informasi tambahan pencairan.
     *
     * Nominal, tanggal, metode pembayaran, status,
     * dan pengguna pemroses tidak dapat diubah melalui update.
     *
     * Tujuannya menjaga riwayat transaksi tetap konsisten.
     */
    public function update(Request $request, int $id_pencairan): JsonResponse
    {
        try {
            $user = $request->user('api');

            if (!$user) {
                return $this->failure(
                    'Pengguna belum terautentikasi.',
                    null,
                    401
                );
            }

            $role = $this->getRole($user);

            if (!in_array($role, ['admin','ketua', 'bendahara'], true)) {
                return $this->failure(
                    'Anda tidak memiliki akses untuk memperbarui data pencairan.',
                    null,
                    403
                );
            }

            $item = PencairanPinjaman::query()
                ->find($id_pencairan);

            if (!$item) {
                return $this->failure(
                    'Data pencairan pinjaman tidak ditemukan.',
                    null,
                    404
                );
            }

            $validated = $request->validate([
                'nomor_referensi' => [
                    'sometimes',
                    'nullable',
                    'string',
                    'max:255',
                ],
                'catatan' => [
                    'sometimes',
                    'nullable',
                    'string',
                ],
            ]);

            $item->fill($validated);
            $item->save();

            return $this->success(
                'Informasi pencairan pinjaman berhasil diperbarui.',
                $item->fresh()
            );

        } catch (ValidationException $e) {
            return $this->failure(
                'Validasi gagal.',
                $e->errors(),
                422
            );
        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal memperbarui informasi pencairan pinjaman.',
                $e
            );
        }
    }

    /**
     * Pencairan yang sudah berhasil merupakan riwayat keuangan.
     * Tidak boleh dihapus melalui endpoint destroy.
     */
    public function destroy(Request $request, int $id_pencairan): JsonResponse
    {
        try {
            $user = $request->user('api');

            if (!$user) {
                return $this->failure(
                    'Pengguna belum terautentikasi.',
                    null,
                    401
                );
            }

            $role = $this->getRole($user);

            if (!in_array($role, ['admin', 'ketua'], true)) {
                return $this->failure(
                    'Hanya Admin atau Ketua yang dapat mengakses proses pengelolaan data ini.',
                    null,
                    403
                );
            }

            $item = PencairanPinjaman::query()
                ->find($id_pencairan);

            if (!$item) {
                return $this->failure(
                    'Data pencairan pinjaman tidak ditemukan.',
                    null,
                    404
                );
            }

            return $this->failure(
                'Pencairan yang sudah tercatat tidak dapat dihapus. Riwayat pencairan harus tetap dipertahankan.',
                null,
                422
            );

        } catch (Throwable $e) {
            return $this->exceptionResponse(
                'Gagal memproses penghapusan data pencairan.',
                $e
            );
        }
    }

    /**
     * Mengambil role pengguna.
     * Mengikuti pola role/id_peran pada PinjamanController.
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
     * Role yang dapat melihat seluruh data pencairan.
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
}
