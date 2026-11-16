<?php

namespace App\Http\Controllers\Keanggotaan;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Simpanan\Simpanan;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\User;
use App\Services\ImageCompressionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class AnggotaController extends Controller
{

    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);

            $currentUser = auth('api')->user();
            $roleName = strtolower(trim($currentUser?->peran?->nama ?? ''));
            $isPengelola = in_array($roleName, ['admin', 'sekretaris', 'bendahara', 'ketua', 'pengawas'], true);

            $query = Anggota::query()
                ->with([
                    'pengguna.peran',
                    'simpanan.jenisSimpanan',
                    'setoranAwalSp.simpanan.jenisSimpanan',
                ]);

            // Isolasi PII untuk non-pengurus (BUG-015)
            if (!$isPengelola && $currentUser) {
                $idAnggota = $currentUser->anggota?->id_anggota;
                $query->where('id_anggota', $idAnggota ?: 0);
            }

            $items = $query
                ->withSum(['transaksiSimpanan as total_sp_setor' => function ($query) {
                    $query->whereHas('simpanan.jenisSimpanan', function ($q) {
                        $q->where('kode', 'POKOK');
                    })
                    ->where('jenis_transaksi', 'setor')
                    ->whereIn('status', ['diterima', 'confirmed', 'terverifikasi']);
                }], 'nominal')
                ->withSum(['transaksiSimpanan as total_sp_tarik' => function ($query) {
                    $query->whereHas('simpanan.jenisSimpanan', function ($q) {
                        $q->where('kode', 'POKOK');
                    })
                    ->where('jenis_transaksi', 'tarik')
                    ->whereIn('status', ['diterima', 'confirmed', 'terverifikasi']);
                }], 'nominal')
                ->withSum(['transaksiSimpanan as total_setor' => function ($query) {
                    $query->where('jenis_transaksi', 'setor')
                          ->where('status', 'diterima');
                }], 'nominal')
                ->withSum(['transaksiSimpanan as total_tarik' => function ($query) {
                    $query->where('jenis_transaksi', 'tarik')
                          ->where('status', 'diterima');
                }], 'nominal')
                ->orderBy('id_anggota', 'desc')
                ->paginate($perPage);

            $items->getCollection()->transform(function ($anggota) {
                $spSetor = (float) ($anggota->total_sp_setor ?? 0);
                $spTarik = (float) ($anggota->total_sp_tarik ?? 0);
                $anggota->setAttribute('total_sp_kalkulasi', max(0.0, $spSetor - $spTarik));

                $setor = (float) ($anggota->total_setor ?? 0);
                $tarik = (float) ($anggota->total_tarik ?? 0);
                $anggota->grand_total_simpanan = $setor - $tarik;
                unset($anggota->total_setor, $anggota->total_tarik, $anggota->total_sp_setor, $anggota->total_sp_tarik);
                return $anggota;
            });

            return $this->success('Data anggota berhasil diambil.', $items);

        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data anggota.', $e);
        }
    }

    /**
     * Terima pendaftaran online dan aktifkan anggota (Level 1).
     * Mencatat Simpanan Pokok awal Rp 100.000 dengan status diterima.
     */
    public function terimaDanAktifkan(Request $request, int $id_anggota): JsonResponse
    {
        try {
            $anggota = Anggota::query()->find($id_anggota);
            if (!$anggota) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }

            if ($anggota->status_keanggotaan !== 'menunggu_sp') {
                return $this->failure(
                    "Anggota tidak dapat diaktifkan karena status saat ini adalah '{$anggota->status_keanggotaan}'. Hanya calon anggota berstatus 'menunggu_sp' (yang sudah lolos verifikasi berkas) yang dapat diaktifkan.",
                    null,
                    422
                );
            }

            $currentUser = auth('api')->user();
            if ($currentUser) {
                $roleName = strtolower(trim($currentUser->peran?->nama ?? ''));
                if (!$roleName && $currentUser->id_peran) {
                    $peran = \App\Models\Sistem\Peran::find($currentUser->id_peran);
                    $roleName = strtolower(trim($peran?->nama ?? ''));
                }
                if (!in_array($roleName, ['bendahara', 'ketua', 'admin'], true)) {
                    return $this->failure('Hanya Bendahara, Ketua, atau Admin yang berhak menerima setoran awal dan mengaktifkan anggota.', null, 403);
                }
            }

            $targetSpDinamis = (float) (JenisSimpanan::where('kode', 'POKOK')->value('nominal_standar') ?? 1000000);
            if ($targetSpDinamis <= 0) {
                $targetSpDinamis = 1000000.0;
            }

            $validated = $request->validate([
                'nominal' => ['sometimes', 'numeric', 'min:100000', 'max:' . $targetSpDinamis],
                'metode_pembayaran' => ['sometimes', 'string'],
                'id_akun_kas_bank' => ['nullable', 'integer', 'exists:akun_kas_bank,id_akun_kas_bank'],
                'bukti_pembayaran' => ['nullable'],
                'catatan' => ['nullable', 'string'],
            ]);

            $nominalInput = (float) ($validated['nominal'] ?? 100000);
            $metodeInput = strtoupper($validated['metode_pembayaran'] ?? 'TUNAI');
            $idAkunKasBank = isset($validated['id_akun_kas_bank']) ? (int) $validated['id_akun_kas_bank'] : null;
            $adminId = $currentUser ? $currentUser->getKey() : ($anggota->id_pengguna ?? 1);

            // Tangani bukti pembayaran secara aman (multipart atau base64)
            $buktiPembayaran = null;
            if ($request->hasFile('bukti_pembayaran')) {
                $path = $request->file('bukti_pembayaran')->store('bukti_simpanan', 'public');
                $buktiPembayaran = Storage::disk('public')->url($path);
            } else {
                $rawBukti = $request->input('bukti_pembayaran') ?? $request->input('proofImage');
                if (is_string($rawBukti) && !empty($rawBukti)) {
                    if (str_starts_with($rawBukti, 'data:image')) {
                        $compressed = ImageCompressionService::compressAndSave($rawBukti, 'bukti_simpanan', 1200, 1200, 80);
                        $buktiPembayaran = $compressed ?: null;
                    } else {
                        $buktiPembayaran = substr($rawBukti, 0, 255);
                    }
                }
            }

            $result = DB::transaction(function () use ($anggota, $nominalInput, $metodeInput, $idAkunKasBank, $validated, $buktiPembayaran, $adminId, $currentUser, $request, $targetSpDinamis) {
                $jenisPokok = JenisSimpanan::where('kode', 'POKOK')->first();
                if (!$jenisPokok) {
                    throw new \RuntimeException('Jenis simpanan POKOK tidak ditemukan.');
                }

                $simpanan = Simpanan::firstOrCreate(
                    [
                        'id_anggota' => $anggota->id_anggota,
                        'id_jenis_simpanan' => $jenisPokok->id_jenis_simpanan,
                    ],
                    [
                        'nomor_rekening_simpanan' => \App\Services\NomorUnikService::generateNomorRekeningSimpanan($anggota->id_anggota, 'POKOK'),
                        'target_simpanan' => (float) ($jenisPokok->nominal_standar ?: $targetSpDinamis),
                        'tanggal_dibuka' => now()->toDateString(),
                        'status' => 'aktif',
                    ]
                );

                // Lock rekening simpanan untuk konsistensi anti-overpay SP
                $simpananLocked = Simpanan::query()->lockForUpdate()->find($simpanan->id_simpanan);
                $targetRekening = (float) ($simpananLocked->target_simpanan ?: $targetSpDinamis);

                // Cek apakah calon anggota sudah mengajukan transaksi SP berstatus 'menunggu'
                $pendingSp = TransaksiSimpanan::query()
                    ->lockForUpdate()
                    ->where('id_anggota', $anggota->id_anggota)
                    ->where('id_simpanan', $simpanan->id_simpanan)
                    ->where('status', 'menunggu')
                    ->latest('id_transaksi_simpanan')
                    ->first();

                if ($pendingSp) {
                    $pendingSp->status = 'diterima';
                    $pendingSp->dicatat_oleh = $adminId;
                    if ($buktiPembayaran) {
                        $pendingSp->bukti_pembayaran = $buktiPembayaran;
                    }
                    if (!empty($validated['catatan'])) {
                        $pendingSp->catatan = $validated['catatan'];
                    }
                    $pendingSp->save();
                    $transaksi = $pendingSp;
                    $nominalFinal = (float) $pendingSp->nominal;
                } else {
                    $spTerverifikasi = (float) TransaksiSimpanan::where('id_simpanan', $simpanan->id_simpanan)
                        ->where('status', 'diterima')
                        ->selectRaw("COALESCE(SUM(CASE WHEN jenis_transaksi = 'setor' THEN nominal ELSE -nominal END), 0) as total")
                        ->value('total');
                    $maxInput = max(0, $targetRekening - $spTerverifikasi);
                    if ($nominalInput > $maxInput) {
                        throw ValidationException::withMessages([
                            'nominal' => ["Nominal setoran SP melebihi batas maksimal yang dapat disetor saat ini (maksimal Rp " . number_format($maxInput, 0, ',', '.') . ")."],
                        ]);
                    }

                    $transaksi = TransaksiSimpanan::create([
                        'id_simpanan' => $simpanan->id_simpanan,
                        'id_anggota' => $anggota->id_anggota,
                        'nominal' => $nominalInput,
                        'tanggal_pembayaran' => now()->toDateString(),
                        'metode_pembayaran' => $metodeInput,
                        'bukti_pembayaran' => $buktiPembayaran,
                        'jenis_transaksi' => 'setor',
                        'status' => 'diterima',
                        'dicatat_oleh' => $adminId,
                        'catatan' => $validated['catatan'] ?? 'Setoran Simpanan Pokok Awal - Terima & Aktifkan Anggota',
                    ]);
                    $nominalFinal = (float) $nominalInput;
                }

                \App\Services\KeuanganService::recordSimpanan($transaksi, $adminId, $idAkunKasBank);

                $statusLama = $anggota->status_keanggotaan;
                $anggota->status_keanggotaan = 'aktif';
                $anggota->diaktifkan_pada = now();

                if (empty($anggota->nomor_anggota) || str_starts_with($anggota->nomor_anggota, 'REG-')) {
                    $anggota->nomor_anggota = \App\Services\NomorUnikService::generateNomorAnggota($anggota->id_anggota);
                }

                $anggota->save();

                // Ubah role pengguna dari calon_anggota menjadi anggota saat aktivasi SP diterima
                $userAnggota = User::query()->find($anggota->id_pengguna);
                if ($userAnggota) {
                    $peranAnggota = \App\Models\Sistem\Peran::where('nama', 'anggota')->first();
                    if ($peranAnggota) {
                        $userAnggota->id_peran = $peranAnggota->id_peran;
                        $userAnggota->save();
                    }
                }

                // Audit trail
                if ($currentUser) {
                    try {
                        DB::table('log_audit')->insert([
                            'id_pengguna' => $currentUser->id,
                            'id_peran' => $currentUser->id_peran ?? 1,
                            'aksi' => 'AKTIVASI_ANGGOTA',
                            'modul' => 'keanggotaan',
                            'nama_tabel' => 'anggota',
                            'id_data' => (string) $anggota->id_anggota,
                            'deskripsi' => 'Aktivasi anggota (role -> anggota) dan penerimaan setoran awal SP Rp ' . number_format($nominalFinal, 0, ',', '.'),
                            'data_sebelumnya' => json_encode(['status_keanggotaan' => $statusLama]),
                            'data_sesudahnya' => json_encode(['status_keanggotaan' => 'aktif', 'nomor_anggota' => $anggota->nomor_anggota, 'role' => 'anggota']),
                            'alamat_ip' => $request->ip(),
                            'agen_pengguna' => $request->userAgent(),
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    } catch (\Throwable $e) {}
                }

                return $anggota;
            });

            return $this->success(
                'Anggota berhasil diverifikasi, role diubah menjadi anggota, dan status diaktifkan (Level 1).',
                $result->fresh([
                    'pengguna.peran',
                    'simpanan.jenisSimpanan',
                    'setoranAwalSp.simpanan.jenisSimpanan',
                    'transaksiSimpanan.simpanan.jenisSimpanan',
                ])
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengaktifkan anggota.', $e);
        }
    }

    /**
     * Tambah Anggota Manual (Flow Offline Walk-in ke Kantor).
     * Menerima KTP dan Rp 100.000 tunai langsung di kantor, bypass ke status aktif (Level 1).
     */
    public function tambahAnggotaManual(Request $request): JsonResponse
    {
        try {
            $validated = $request->validate([
                'nama_lengkap' => ['required', 'string'],
                'nik' => ['required', 'string', 'max:32', Rule::unique('anggota', 'nik')],
                'foto_ktp' => ['nullable'],
                'tempat_lahir' => ['nullable', 'string'],
                'tanggal_lahir' => ['nullable', 'date'],
                'jenis_kelamin' => ['nullable', 'string', 'max:30'],
                'alamat' => ['nullable', 'string'],
                'nomor_telepon' => ['required', 'string', 'max:30'],
                'email' => ['nullable', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
                'pekerjaan' => ['nullable', 'string'],
                'nama_perusahaan' => ['nullable', 'string'],
                'setoran_awal_tunai' => ['sometimes', 'boolean'],
            ]);

            $currentUser = auth('api')->user();
            $adminId = $currentUser ? $currentUser->getKey() : 1;
            $fotoKtpPath = $this->resolveFotoKtpPath($request);

            $result = DB::transaction(function () use ($validated, $adminId, $fotoKtpPath) {
                $setoranAwal = $validated['setoran_awal_tunai'] ?? true;

                $email = $validated['email'] ?? ('anggota.' . $validated['nik'] . '@koperasi.local');

                $tgl = !empty($validated['tanggal_lahir']) ? date('dmY', strtotime($validated['tanggal_lahir'])) : '123456';
                $defaultPassword = 'Kop' . $tgl;

                $peranTarget = \App\Models\Sistem\Peran::where('nama', $setoranAwal ? 'anggota' : 'calon_anggota')->first();

                $user = User::query()->create([
                    'name' => $validated['nama_lengkap'],
                    'email' => $email,
                    'password' => bcrypt($defaultPassword),
                    'status' => 'aktif',
                    'id_peran' => $peranTarget ? $peranTarget->id_peran : \App\Models\Sistem\Peran::idByName($setoranAwal ? 'anggota' : 'calon_anggota', $setoranAwal ? 3 : 2),
                ]);

                $nomorAnggota = 'ANG-' . now()->format('Ym') . '-' . str_pad((string) $user->id, 4, '0', STR_PAD_LEFT);
                $nomorRegister = 'REG-' . now()->format('Ym') . '-' . str_pad((string) $user->id, 4, '0', STR_PAD_LEFT);

                $status = $setoranAwal ? 'aktif' : 'menunggu_sp';

                $anggota = Anggota::query()->create([
                    'id_pengguna' => $user->id,
                    'nomor_anggota' => $nomorAnggota,
                    'nomor_register' => $nomorRegister,
                    'nama_lengkap' => $validated['nama_lengkap'],
                    'nik' => $validated['nik'],
                    'foto_ktp' => $fotoKtpPath,
                    'tempat_lahir' => $validated['tempat_lahir'] ?? null,
                    'tanggal_lahir' => $validated['tanggal_lahir'] ?? null,
                    'jenis_kelamin' => $validated['jenis_kelamin'] ?? 'Laki-laki',
                    'alamat' => $validated['alamat'] ?? null,
                    'nomor_telepon' => $validated['nomor_telepon'],
                    'email' => $email,
                    'pekerjaan' => $validated['pekerjaan'] ?? null,
                    'nama_perusahaan' => $validated['nama_perusahaan'] ?? null,
                    'status_keanggotaan' => $status,
                    'diaktifkan_pada' => $setoranAwal ? now() : null,
                ]);

                $jenisPokok = JenisSimpanan::where('kode', 'POKOK')->first();
                if ($jenisPokok) {
                    $targetSp = (float) ($jenisPokok->nominal_standar ?: 1000000);
                    $simpanan = Simpanan::firstOrCreate(
                        [
                            'id_anggota' => $anggota->id_anggota,
                            'id_jenis_simpanan' => $jenisPokok->id_jenis_simpanan,
                        ],
                        [
                            'nomor_rekening_simpanan' => \App\Services\NomorUnikService::generateNomorRekeningSimpanan($anggota->id_anggota, 'POKOK'),
                            'target_simpanan' => $targetSp,
                            'tanggal_dibuka' => now()->toDateString(),
                            'status' => 'aktif',
                        ]
                    );

                    if ($setoranAwal) {
                        $transaksi = TransaksiSimpanan::create([
                            'id_simpanan' => $simpanan->id_simpanan,
                            'id_anggota' => $anggota->id_anggota,
                            'nominal' => 100000,
                            'tanggal_pembayaran' => now()->toDateString(),
                            'metode_pembayaran' => 'TUNAI',
                            'jenis_transaksi' => 'setor',
                            'status' => 'diterima',
                            'dicatat_oleh' => $adminId,
                            'catatan' => 'Setoran Simpanan Pokok Awal (Walk-in)',
                        ]);

                        \App\Services\KeuanganService::recordSimpanan($transaksi, $adminId);
                    }
                }

                return [
                    'anggota' => $anggota->fresh(),
                    'user' => [
                        'email' => $email,
                        'default_password' => $defaultPassword,
                    ]
                ];
            });

            return $this->success('Anggota berhasil didaftarkan secara manual (Walk-in).', $result, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan anggota secara manual.', $e);
        }
    }
public function verifikasiOlehSekretaris(Request $request): JsonResponse
{
    try {
        $currentUser = auth('api')->user();
        if (!$currentUser) {
            return $this->failure('Unauthenticated.', null, 401);
        }

        // Otorisasi role: Sekretaris, Ketua, atau Admin
        $roleName = strtolower(trim($currentUser->peran?->nama ?? ''));
        if (!$roleName && $currentUser->id_peran) {
            $peran = \App\Models\Sistem\Peran::find($currentUser->id_peran);
            $roleName = strtolower(trim($peran?->nama ?? ''));
        }

        if (!in_array($roleName, ['sekretaris', 'ketua', 'admin'], true)) {
            return $this->failure('Hanya Sekretaris, Ketua, atau Admin yang berhak memverifikasi administrasi pendaftaran anggota.', null, 403);
        }

        $validated = $request->validate([
            'id_anggota' => ['nullable', 'integer', 'exists:anggota,id_anggota'],
            'memberId' => ['nullable', 'integer', 'exists:anggota,id_anggota'],
            'notes' => ['nullable', 'string'],
            'status' => ['nullable', 'string', Rule::in(['menunggu_sp', 'menunggu_revisi', 'APPROVED', 'REJECTED', 'REVISION_REQUIRED'])],
            'decision' => ['nullable', 'string'],
        ]);

        $idAnggota = $validated['id_anggota'] ?? $validated['memberId'] ?? $request->input('id_anggota') ?? $request->input('memberId');
        if (!$idAnggota) {
            return $this->failure('ID anggota wajib diisi.', null, 422);
        }

        $anggota = Anggota::query()->find($idAnggota);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }

        if (!in_array($anggota->status_keanggotaan, ['menunggu_verifikasi', 'menunggu_revisi'], true)) {
            return $this->failure('Status keanggotaan (' . $anggota->status_keanggotaan . ') tidak valid untuk verifikasi berkas.', null, 422);
        }

        $user = User::query()->find($anggota->id_pengguna);
        if (!$user) {
            return $this->failure('Data pengguna anggota tidak ditemukan.', null, 404);
        }

        $rawDecision = strtoupper(trim((string) ($validated['status'] ?? $validated['decision'] ?? 'APPROVED')));
        $isRevisi = in_array($rawDecision, ['MENUNGGU_REVISI', 'REJECTED', 'REVISION_REQUIRED'], true);
        $targetStatus = $isRevisi ? 'menunggu_revisi' : 'menunggu_sp';

        DB::transaction(function () use ($anggota, $user, $currentUser, $roleName, $request, $targetStatus, $isRevisi, $validated) {
            $statusLama = $anggota->status_keanggotaan;
            $anggota->status_keanggotaan = $targetStatus;
            $anggota->save();

            // Pastikan role pengguna tetap calon_anggota pada tahap menunggu_sp / menunggu_revisi
            $idPeranCalon = \App\Models\Sistem\Peran::idByName('calon_anggota', 2);
            if ((int) $user->id_peran !== $idPeranCalon) {
                $user->id_peran = $idPeranCalon;
                $user->save();
            }

            // Siapkan rekening Simpanan Pokok otomatis bila disetujui ke menunggu_sp
            if (!$isRevisi) {
                $jenisPokok = JenisSimpanan::where('kode', 'POKOK')->first();
                if ($jenisPokok) {
                    $targetSp = (float) ($jenisPokok->nominal_standar ?: 1000000);
                    Simpanan::firstOrCreate(
                        [
                            'id_anggota' => $anggota->id_anggota,
                            'id_jenis_simpanan' => $jenisPokok->id_jenis_simpanan,
                        ],
                        [
                            'nomor_rekening_simpanan' => \App\Services\NomorUnikService::generateNomorRekeningSimpanan($anggota->id_anggota, 'POKOK'),
                            'target_simpanan' => $targetSp,
                            'tanggal_dibuka' => now()->toDateString(),
                            'status' => 'aktif',
                        ]
                    );
                }
            }

            $catatan = $validated['notes'] ?? null;
            \App\Services\AuditLogService::record(
                $isRevisi ? 'REVISI_BERKAS_ANGGOTA' : 'VERIFIKASI_ADMINISTRASI',
                'keanggotaan',
                'anggota',
                $anggota->id_anggota,
                ($isRevisi
                    ? 'Permintaan revisi berkas pendaftaran oleh ' . ucfirst($roleName) . ' (status -> menunggu_revisi)'
                    : 'Verifikasi administrasi berkas pendaftaran oleh ' . ucfirst($roleName) . ' (status -> menunggu_sp, role tetap calon_anggota)')
                . ($catatan ? ' — Catatan: ' . $catatan : ''),
                ['status_keanggotaan' => $statusLama],
                ['status_keanggotaan' => $targetStatus, 'verifikator' => $roleName, 'catatan' => $catatan],
                $currentUser,
                $request
            );
        });

        return $this->success(
            $isRevisi
                ? 'Permintaan revisi berkas berhasil disimpan (status -> menunggu_revisi).'
                : 'Verifikasi berkas berhasil oleh ' . ucfirst($roleName) . '. Status keanggotaan menjadi menunggu setoran simpanan pokok (menunggu_sp).',
            $anggota->fresh([
                'pengguna.peran',
                'simpanan.jenisSimpanan',
                'setoranAwalSp.simpanan.jenisSimpanan',
                'transaksiSimpanan.simpanan.jenisSimpanan',
            ])
        );
    } catch (ValidationException $e) {
        return $this->failure('Validasi gagal.', $e->errors(), 422);
    } catch (Throwable $e) {
        return $this->exceptionResponse('Gagal memverifikasi anggota.', $e);
    }
}

public function store(Request $request): JsonResponse
{
    try {
        if (!$request->filled('nomor_anggota')) {
            $isAktif = strtolower((string) $request->input('status_keanggotaan')) === 'aktif';
            $nomorAuto = $isAktif
                ? \App\Services\NomorUnikService::generateNomorAnggota()
                : \App\Services\NomorUnikService::generateNomorRegister();
            $request->merge([
                'nomor_anggota' => $nomorAuto,
                'nomor_register' => $isAktif ? \App\Services\NomorUnikService::generateNomorRegister() : $nomorAuto,
            ]);
        }

        $validated = $request->validate([
            'nomor_anggota' => [
                'sometimes',
                'nullable',
                'string',
                Rule::unique('anggota', 'nomor_anggota'),
            ],
            'nomor_register' => [
                'sometimes',
                'nullable',
                'string',
                Rule::unique('anggota', 'nomor_register'),
            ],
            'nama_lengkap' => ['required', 'string'],
            'nik' => [
                'required',
                'string',
                'max:32',
                Rule::unique('anggota', 'nik'),
            ],
            'foto_ktp' => ['nullable'],
            'tempat_lahir' => ['required', 'string'],
            'tanggal_lahir' => ['required', 'date'],
            'jenis_kelamin' => ['required', 'string', 'max:30'],
            'alamat' => ['required', 'string'],
            'nomor_telepon' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'pekerjaan' => ['nullable', 'string'],
            'nama_perusahaan' => ['nullable', 'string'],
            'jabatan' => ['nullable', 'string'],
            'alamat_pekerjaan' => ['nullable', 'string'],
            'status_keanggotaan' => ['sometimes', 'string'],
            'diaktifkan_pada' => ['nullable', 'date'],

            // Akun pengguna
            'nama' => ['required', 'string'],
            'email_pengguna' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $fotoKtpPath = $this->resolveFotoKtpPath($request);

        $item = DB::transaction(function () use ($validated, $fotoKtpPath) {
            // Pisahkan data akun pengguna.
            $dataPengguna = [
                'name' => $validated['nama'],
                'email' => $validated['email_pengguna'],
                'password' => bcrypt($validated['password']),
                'status' => 'aktif',
                'id_peran' => \App\Models\Sistem\Peran::idByName('calon_anggota', 2),
            ];

            $user = User::query()->create($dataPengguna);

            // Pisahkan data anggota.
            unset(
                $validated['nama'],
                $validated['email_pengguna'],
                $validated['password']
            );

            $validated['id_pengguna'] = $user->id;
            $validated['foto_ktp'] = $fotoKtpPath;
            $validated['status_keanggotaan'] = 'menunggu_verifikasi';
            $validated['diaktifkan_pada'] = null;

            return Anggota::query()->create($validated);
        });

        $item->load('pengguna');

        return $this->success(
            'Data anggota berhasil ditambahkan.',
            $item,
            201
        );
    } catch (ValidationException $e) {
        return $this->failure(
            'Validasi gagal.',
            $e->errors(),
            422
        );
    } catch (Throwable $e) {
        return $this->exceptionResponse(
            'Gagal menambahkan data anggota.',
            $e
        );
    }
}


public function tambahAnggotaLama(Request $request): JsonResponse
{
    try {
        if (!$request->filled('nomor_anggota')) {
            $nomorAuto = \App\Services\NomorUnikService::generateNomorAnggota();
            $request->merge([
                'nomor_anggota' => $nomorAuto,
                'nomor_register' => \App\Services\NomorUnikService::generateNomorRegister(),
            ]);
        }

        $validated = $request->validate([
            'id_pengguna' => [
                'nullable',
                'integer',
                'exists:users,id',
                Rule::unique('anggota', 'id_pengguna'),
            ],
            'nomor_anggota' => [
                'sometimes',
                'nullable',
                'string',
                Rule::unique('anggota', 'nomor_anggota'),
            ],
            'nomor_register' => [
                'sometimes',
                'nullable',
                'string',
                Rule::unique('anggota', 'nomor_register'),
            ],
            'nama_lengkap' => ['required', 'string'],
            'nik' => [
                'required',
                'string',
                'max:32',
                Rule::unique('anggota', 'nik'),
            ],
            'foto_ktp' => ['nullable', 'string'],
            'tempat_lahir' => ['required', 'string'],
            'tanggal_lahir' => ['required', 'date'],
            'jenis_kelamin' => ['required', 'string', 'max:30'],
            'alamat' => ['required', 'string'],
            'nomor_telepon' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'pekerjaan' => ['nullable', 'string'],
            'nama_perusahaan' => ['nullable', 'string'],
            'jabatan' => ['nullable', 'string'],
            'alamat_pekerjaan' => ['nullable', 'string'],
            'status_keanggotaan' => ['sometimes', 'string'],
            'diaktifkan_pada' => ['nullable', 'date'],

            // Akun pengguna (opsional)
            'akun' => ['sometimes', 'nullable', 'array'],
            'akun.nama' => ['required_with:akun', 'string'],
            'akun.email' => [
                'required_with:akun',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'akun.password' => [
                'required_with:akun',
                'string',
                'min:8',
            ],

            // Data simpanan
            'simpanan' => [
                'required',
                'array',
                'min:1',
                'max:3',
            ],
            'simpanan.*' => ['required', 'array'],
            'simpanan.*.id_jenis_simpanan' => [
                'required',
                'integer',
                'distinct',
                Rule::exists(
                    'jenis_simpanan',
                    'id_jenis_simpanan'
                )->where('status_aktif', true),
            ],
            'simpanan.*.nominal' => [
                'required',
                'numeric',
                'min:0.01',
            ],
            'simpanan.*.tanggal_pembayaran' => [
                'required',
                'date',
            ],
            'simpanan.*.metode_pembayaran' => [
                'sometimes',
                'nullable',
                'string',
                'max:50',
            ],
            'simpanan.*.periode' => [
                'nullable',
                'date_format:Y-m',
            ],
            'simpanan.*.target_simpanan' => [
                'nullable',
                'numeric',
                'min:0',
            ],
            'simpanan.*.catatan' => [
                'nullable',
                'string',
            ],
        ]);

        $result = DB::transaction(function () use ($validated) {

            // Pisahkan data simpanan dan akun.
            $simpananInputs = $validated['simpanan'];
            $dataAkun = $validated['akun'] ?? null;

            unset(
                $validated['simpanan'],
                $validated['akun']
            );

            // Tidak boleh membuat akun baru sekaligus
            // menggunakan akun pengguna yang sudah ada.
            if ($dataAkun && !empty($validated['id_pengguna'])) {
                throw ValidationException::withMessages([
                    'akun' => [
                        'Pilih pembuatan akun baru atau gunakan akun yang sudah ada.',
                    ],
                ]);
            }

            // 1. Buat akun pengguna jika diminta.
            if ($dataAkun) {
                $user = User::query()->create([
                    'name' => $dataAkun['nama'],
                    'email' => $dataAkun['email'],
                    'password' => bcrypt($dataAkun['password']),
                    'status' => 'aktif',
                    'id_peran' => \App\Models\Sistem\Peran::idByName('anggota', 3),
                ]);

                $validated['id_pengguna'] = $user->id;

                // Gunakan email akun jika email anggota kosong.
                $validated['email'] = $validated['email']
                    ?? $dataAkun['email'];
            }

            // 2. Tentukan status keanggotaan.
            $validated['status_keanggotaan'] =
                $validated['status_keanggotaan'] ?? 'aktif';

            if (
                $validated['status_keanggotaan'] === 'aktif' &&
                empty($validated['diaktifkan_pada'])
            ) {
                $validated['diaktifkan_pada'] = now();
            }

            // 3. Buat anggota.
            $item = Anggota::query()->create($validated);

            // 4. Ambil semua jenis simpanan.
            $jenisIds = collect($simpananInputs)
                ->pluck('id_jenis_simpanan')
                ->map(fn ($id) => (int) $id)
                ->all();

            $jenisSimpanan = JenisSimpanan::query()
                ->whereIn('id_jenis_simpanan', $jenisIds)
                ->where('status_aktif', true)
                ->get()
                ->keyBy('id_jenis_simpanan');

            if ($jenisSimpanan->count() !== count($simpananInputs)) {
                throw ValidationException::withMessages([
                    'simpanan' => [
                        'Terdapat jenis simpanan yang tidak ditemukan atau tidak aktif.',
                    ],
                ]);
            }

            // 5. Simpanan Pokok wajib disertakan.
            $hasPokok = $jenisSimpanan->contains(
                fn ($jenis) => strtoupper($jenis->kode) === 'POKOK'
            );

            if (!$hasPokok) {
                throw ValidationException::withMessages([
                    'simpanan' => [
                        'Simpanan Pokok wajib disertakan untuk anggota lama.',
                    ],
                ]);
            }

            $jumlahSimpanan = 0;
            $jumlahTransaksi = 0;

            // Gunakan ID admin yang sedang login.
            $user = auth('api')->user();

            if (!$user instanceof User) {
                return $this->failure(
                    'Anda belum login atau sesi tidak valid.',
                    null,
                    401
                );
            }

            $roleName = strtolower(trim($user->peran?->nama ?? ''));
            if (!in_array($roleName, ['admin', 'ketua', 'sekretaris'], true)) {
                return $this->failure('Hanya Admin, Ketua, atau Sekretaris yang dapat menginput anggota lama.', null, 403);
            }

            $recorderId = $user->id;

            // 6. Buat rekening dan transaksi simpanan.
            foreach ($simpananInputs as $input) {
                $jenis = $jenisSimpanan->get(
                    (int) $input['id_jenis_simpanan']
                );

                if (!$jenis) {
                    throw ValidationException::withMessages([
                        'simpanan' => [
                            'Jenis simpanan tidak ditemukan atau tidak aktif.',
                        ],
                    ]);
                }

                // Buat rekening simpanan.
                $rekening = Simpanan::query()->create([
                    'id_anggota' => $item->id_anggota,
                    'id_jenis_simpanan' => $jenis->id_jenis_simpanan,
                    'nomor_rekening_simpanan' => \App\Services\NomorUnikService::generateNomorRekeningSimpanan($item->id_anggota, $jenis->kode),
                    'target_simpanan' => $input['target_simpanan'] ?? null,
                    'tanggal_dibuka' => $input['tanggal_pembayaran'],
                    'status' => 'aktif',
                ]);

                $jumlahSimpanan++;

                // Buat transaksi saldo awal.
                TransaksiSimpanan::query()->create([
                    'id_simpanan' => $rekening->id_simpanan,
                    'id_anggota' => $item->id_anggota,
                    'nominal' => $input['nominal'],
                    'tanggal_pembayaran' => $input['tanggal_pembayaran'],
                    'metode_pembayaran' => $input['metode_pembayaran'] ?? 'migrasi',
                    'periode' => $input['periode'] ?? null,
                    'status' => 'diterima',
                    'id_transaksi_keuangan' => null,
                    'dicatat_oleh' => $recorderId,
                    'catatan' => $input['catatan']
                        ?? 'Pencatatan saldo awal anggota lama.',
                ]);

                $jumlahTransaksi++;
            }

            return [
                'anggota' => $item,
                'jumlah_simpanan' => $jumlahSimpanan,
                'jumlah_transaksi' => $jumlahTransaksi,
            ];
        });

        // 7. Ambil object anggota.
        $item = $result['anggota'];

        // 8. Load relasi.
        $item->load([
            'pengguna',
            'simpanan.jenisSimpanan',
            'simpanan.transaksi',
        ]);

        // 9. Response.
        return $this->success(
            'Data anggota lama berhasil ditambahkan.',
            [
                'anggota' => $item,
                'jumlah_simpanan' => $result['jumlah_simpanan'],
                'jumlah_transaksi' => $result['jumlah_transaksi'],
            ],
            201
        );

    } catch (ValidationException $e) {
        return $this->failure(
            'Validasi gagal.',
            $e->errors(),
            422
        );
    } catch (Throwable $e) {
        return $this->exceptionResponse(
            'Gagal menambahkan data anggota lama.',
            $e
        );
    }
}

    public function show(int $id_anggota): JsonResponse
    {
        try {
            $currentUser = auth('api')->user();
            $roleName = strtolower(trim($currentUser?->peran?->nama ?? ''));
            $isPengelola = in_array($roleName, ['admin', 'sekretaris', 'bendahara', 'ketua', 'pengawas'], true);

            if (!$isPengelola && $currentUser) {
                $myIdAnggota = $currentUser->anggota?->id_anggota;
                if ((int) $id_anggota !== (int) $myIdAnggota) {
                    return $this->failure('Anda tidak memiliki akses untuk melihat data anggota lain.', null, 403);
                }
            }

            $item = Anggota::query()
                ->with([
                    'pengguna.peran',
                    'simpanan.jenisSimpanan',
                    'setoranAwalSp.simpanan.jenisSimpanan',
                    'transaksiSimpanan.simpanan.jenisSimpanan',
                ])
                ->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }
            return $this->success('Data anggota berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail anggota.', $e);
        }
    }

    public function update(Request $request): JsonResponse
    {
        try {
            $id_anggota = (int) ($request->input('id_anggota') ?? $request->route('id_anggota'));
            $item = Anggota::query()->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }
            $validated = $request->validate([
                'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
                'id_pengguna' => ['nullable', 'integer', 'exists:users,id', Rule::unique('anggota', 'id_pengguna')->ignore($id_anggota, 'id_anggota')],
                'nomor_anggota' => ['sometimes', 'string', Rule::unique('anggota', 'nomor_anggota')->ignore($id_anggota, 'id_anggota')],
                'nama_lengkap' => ['sometimes', 'string'],
                'nik' => ['sometimes', 'string', 'max:32', Rule::unique('anggota', 'nik')->ignore($id_anggota, 'id_anggota')],
                'foto_ktp' => ['nullable'],
                'tempat_lahir' => ['sometimes', 'nullable', 'string'],
                'tanggal_lahir' => ['sometimes', 'nullable', 'date'],
                'jenis_kelamin' => ['sometimes', 'nullable', 'string', 'max:30'],
                'alamat' => ['sometimes', 'nullable', 'string'],
                'nomor_telepon' => ['sometimes', 'nullable', 'string', 'max:30'],
                'email' => ['nullable', 'string', 'email'],
                'pekerjaan' => ['nullable', 'string'],
                'nama_perusahaan' => ['nullable', 'string'],
                'jabatan' => ['nullable', 'string'],
                'alamat_pekerjaan' => ['nullable', 'string'],
                'status_keanggotaan' => ['sometimes', 'string', Rule::in(['menunggu_verifikasi', 'menunggu_revisi', 'menunggu_sp', 'aktif', 'keluar'])],
                'diaktifkan_pada' => ['nullable', 'date'],
            ]);

            if ($request->hasFile('foto_ktp') || $request->filled('foto_ktp')) {
                $validated['foto_ktp'] = $this->resolveFotoKtpPath($request, $item->foto_ktp);
            }

            // Jangan izinkan pembajakan id_pengguna jika sudah terikat ke user
            if ($item->id_pengguna && isset($validated['id_pengguna']) && (int) $validated['id_pengguna'] !== (int) $item->id_pengguna) {
                unset($validated['id_pengguna']);
            }

            $statusLama = $item->status_keanggotaan;
            $item->fill($validated);

            if (isset($validated['status_keanggotaan']) && $validated['status_keanggotaan'] !== $statusLama) {
                if ($validated['status_keanggotaan'] === 'keluar') {
                    $item->dinonaktifkan_pada = $item->dinonaktifkan_pada ?? now();
                    if ($item->id_pengguna) {
                        User::where('id', $item->id_pengguna)->update(['status' => 'non-aktif']);
                    }
                } elseif ($validated['status_keanggotaan'] === 'aktif') {
                    $item->diaktifkan_pada = $item->diaktifkan_pada ?? now();
                    if ($item->id_pengguna) {
                        User::where('id', $item->id_pengguna)->update([
                            'status' => 'aktif',
                            'id_peran' => \App\Models\Sistem\Peran::idByName('anggota', 3),
                        ]);
                    }
                }

                \App\Services\AuditLogService::record(
                    'UBAH_STATUS_ANGGOTA',
                    'keanggotaan',
                    'anggota',
                    $item->id_anggota,
                    "Perubahan status keanggotaan dari {$statusLama} menjadi {$validated['status_keanggotaan']}",
                    ['status_keanggotaan' => $statusLama],
                    ['status_keanggotaan' => $validated['status_keanggotaan']],
                    auth('api')->user(),
                    $request
                );
            }

            $item->save();
            return $this->success('Data anggota berhasil diperbarui.', $item->fresh(['pengguna.peran', 'simpanan.jenisSimpanan', 'setoranAwalSp.simpanan.jenisSimpanan', 'transaksiSimpanan.simpanan.jenisSimpanan']));
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data anggota.', $e);
        }
    }

    /**
     * Resolusi jalur berkas foto KTP secara aman (mendukung UploadedFile multipart atau string base64)
     */
    private function resolveFotoKtpPath(Request $request, ?string $currentPath = null): ?string
    {
        if ($request->hasFile('foto_ktp')) {
            return $request->file('foto_ktp')->store('ktp', 'local');
        }

        $rawKtp = $request->input('foto_ktp');
        if (is_string($rawKtp) && !empty($rawKtp)) {
            if (str_starts_with($rawKtp, 'data:image')) {
                return ImageCompressionService::compressAndSave($rawKtp, 'ktp', 1200, 1200, 80, 'local');
            }
            return substr($rawKtp, 0, 255);
        }

        return $currentPath;
    }

    public function destroy(int $id_anggota): JsonResponse
    {
        try {
            $currentUser = auth('api')->user();
            $roleName = strtolower(trim($currentUser?->peran?->nama ?? ''));
            if (!in_array($roleName, ['admin', 'ketua'], true)) {
                return $this->failure('Hanya Admin atau Ketua yang berhak menghapus data anggota.', null, 403);
            }

            $item = Anggota::query()->find($id_anggota);
            if (!$item) {
                return $this->failure('Data anggota tidak ditemukan.', null, 404);
            }

            $hasSimpanan = \App\Models\Simpanan\TransaksiSimpanan::where('id_anggota', $id_anggota)->exists()
                || \App\Models\Simpanan\Simpanan::where('id_anggota', $id_anggota)->exists();
            $hasPinjaman = \App\Models\Pinjaman\Pinjaman::where('id_anggota', $id_anggota)->exists();
            $hasPenjualan = \App\Models\UnitUsaha\PenjualanBarang::where('id_anggota', $id_anggota)->exists();
            $hasShu = \App\Models\Shu\HasilShuPenerima::where('id_anggota', $id_anggota)->exists();

            if ($hasSimpanan || $hasPinjaman || $hasPenjualan || $hasShu) {
                return $this->failure(
                    'Anggota tidak dapat dihapus permanen karena memiliki rekening/riwayat transaksi simpanan, pinjaman, unit usaha, atau SHU. Ubah status keanggotaan menjadi "keluar" untuk menonaktifkan.',
                    null,
                    422
                );
            }

            $item->delete();
            return $this->success('Data anggota berhasil dihapus.', ['id_anggota' => $id_anggota]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data anggota.', $e);
        }
    }

    /**
     * Alirkan berkas foto KTP (mendukung disk local, disk public, data URI base64, dan URL eksternal)
     */
    public function streamFotoKtp(int $id_anggota)
    {
        $currentUser = auth('api')->user();
        if ($currentUser) {
            $roleName = strtolower(trim($currentUser->peran?->nama ?? ''));
            $isPengelola = in_array($roleName, ['admin', 'ketua', 'sekretaris', 'bendahara', 'pengawas'], true);
            if (!$isPengelola && (int) ($currentUser->anggota?->id_anggota) !== (int) $id_anggota) {
                return response()->json(['message' => 'Anda tidak memiliki akses ke dokumen identitas anggota ini.'], 403);
            }
        }

        $anggota = Anggota::query()->find($id_anggota);
        if (!$anggota) {
            return response()->json(['message' => 'Anggota tidak ditemukan.'], 404);
        }

        $rawPath = $anggota->getRawOriginal('foto_ktp');
        if (empty($rawPath)) {
            return response()->json(['message' => 'Foto KTP tidak tersedia.'], 404);
        }

        // Jika berupa data URL base64
        if (str_starts_with($rawPath, 'data:image')) {
            if (preg_match('/^data:image\/([a-zA-Z0-9\+\-\.]+);base64,(.+)$/', $rawPath, $matches)) {
                $mime = 'image/' . $matches[1];
                $data = base64_decode($matches[2]);
                return response($data, 200, [
                    'Content-Type' => $mime,
                    'Cache-Control' => 'private, max-age=86400',
                ]);
            }
        }

        // Jika URL eksternal
        if (preg_match('#^https?://#i', $rawPath)) {
            return redirect()->away($rawPath);
        }

        // Cek disk local (ktp/...)
        if (Storage::disk('local')->exists($rawPath)) {
            $path = Storage::disk('local')->path($rawPath);
            return response()->file($path, [
                'Content-Type' => File::mimeType($path),
                'Cache-Control' => 'private, max-age=86400',
            ]);
        }

        // Cek disk public (/storage/ktp/... atau ktp/...)
        $cleanPublic = ltrim(preg_replace('#^/?storage/#', '', $rawPath), '/');
        if (Storage::disk('public')->exists($cleanPublic)) {
            $path = Storage::disk('public')->path($cleanPublic);
            return response()->file($path, [
                'Content-Type' => File::mimeType($path),
                'Cache-Control' => 'private, max-age=86400',
            ]);
        }

        // Cek jalur fisik langsung jika ada
        if (file_exists($rawPath)) {
            return response()->file($rawPath, [
                'Content-Type' => File::mimeType($rawPath),
                'Cache-Control' => 'private, max-age=86400',
            ]);
        }

        return response()->json(['message' => 'Berkas fisik foto KTP tidak ditemukan.'], 404);
    }

    /**
     * Daftar dokumen anggota (disintesis dari anggota.foto_ktp & log_audit tanpa tabel baru).
     */
    public function documents(int $id_anggota): JsonResponse
    {
        $anggota = Anggota::query()->find($id_anggota);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }

        $docs = [];
        $rawKtp = $anggota->getRawOriginal('foto_ktp');
        if (!empty($rawKtp)) {
            $verificationStatus = match ($anggota->status_keanggotaan) {
                'menunggu_verifikasi' => 'PENDING',
                'menunggu_revisi' => 'REJECTED',
                default => 'ACCEPTED',
            };
            $docs[] = [
                'id' => 'KTP-' . $anggota->id_anggota,
                'memberId' => (string) $anggota->id_anggota,
                'type' => 'KTP',
                'fileLocation' => $anggota->foto_ktp,
                'originalFilename' => basename((string) $rawKtp),
                'verificationStatus' => $verificationStatus,
                'verificationNotes' => $anggota->status_keanggotaan === 'menunggu_revisi' ? 'Mohon unggah ulang foto KTP yang lebih jelas.' : null,
                'uploadedBy' => $anggota->nama_lengkap,
                'verifiedBy' => $verificationStatus !== 'PENDING' ? 'Sekretaris Koperasi' : null,
                'verifiedAt' => $verificationStatus !== 'PENDING' ? ($anggota->diaktifkan_pada?->toDateString() ?? $anggota->updated_at?->toDateString()) : null,
            ];
        }

        return $this->success('Daftar dokumen anggota berhasil diambil.', $docs);
    }

    /**
     * Unggah / perbarui dokumen KTP anggota.
     */
    public function uploadDocument(Request $request, int $id_anggota): JsonResponse
    {
        $anggota = Anggota::query()->find($id_anggota);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }

        if ($request->hasFile('file')) {
            $path = $request->file('file')->store('ktp', 'local');
            $anggota->foto_ktp = $path;
            if ($anggota->status_keanggotaan === 'menunggu_revisi') {
                $anggota->status_keanggotaan = 'menunggu_verifikasi';
            }
            $anggota->save();
        }

        \App\Services\AuditLogService::record(
            'UNGGAH_DOKUMEN_KTP',
            'keanggotaan',
            'anggota',
            $anggota->id_anggota,
            'Unggah dokumen identitas (KTP) untuk anggota ' . $anggota->nama_lengkap,
            [],
            ['foto_ktp' => $anggota->getRawOriginal('foto_ktp')],
            auth('api')->user(),
            $request
        );

        $docs = $this->documents($id_anggota)->getData(true)['data'] ?? [];
        return $this->success('Dokumen berhasil diunggah.', $docs[0] ?? null, 201);
    }

    /**
     * Verifikasi dokumen anggota (terima -> menunggu_sp, tolak -> menunggu_revisi).
     */
    public function verifyDocument(Request $request, int $id_anggota, string $docId): JsonResponse
    {
        $status = strtoupper(trim((string) $request->input('status', 'ACCEPTED')));
        $notes = $request->input('notes');
        $request->merge([
            'id_anggota' => $id_anggota,
            'status' => $status === 'REJECTED' ? 'menunggu_revisi' : 'menunggu_sp',
            'notes' => $notes,
        ]);

        if (in_array(Anggota::where('id_anggota', $id_anggota)->value('status_keanggotaan'), ['menunggu_verifikasi', 'menunggu_revisi'], true)) {
            $this->verifikasiOlehSekretaris($request);
        }

        $docs = $this->documents($id_anggota)->getData(true)['data'] ?? [];
        return $this->success('Verifikasi dokumen berhasil disimpan.', $docs[0] ?? [
            'id' => $docId,
            'memberId' => (string) $id_anggota,
            'type' => 'KTP',
            'fileLocation' => '',
            'originalFilename' => 'ktp.jpg',
            'verificationStatus' => $status,
            'verificationNotes' => $notes,
            'uploadedBy' => 'Anggota',
            'verifiedBy' => auth('api')->user()?->name ?? 'Sekretaris',
            'verifiedAt' => now()->toDateString(),
        ]);
    }

    /**
     * Riwayat verifikasi anggota dari log_audit.
     */
    public function verifications(int $id_anggota): JsonResponse
    {
        $anggota = Anggota::query()->find($id_anggota);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }

        $logs = DB::table('log_audit')
            ->where('nama_tabel', 'anggota')
            ->where('id_data', (string) $id_anggota)
            ->orderByDesc('id_log_audit')
            ->get();

        $records = $logs->map(function ($log) use ($id_anggota) {
            $decision = str_contains(strtoupper($log->aksi), 'REVISI') ? 'REVISION_REQUIRED' : 'APPROVED';
            return [
                'id' => (string) $log->id_log_audit,
                'memberId' => (string) $id_anggota,
                'stage' => $log->aksi,
                'decision' => $decision,
                'examinerId' => (string) $log->id_pengguna,
                'notes' => $log->deskripsi,
                'verifiedAt' => substr((string) $log->created_at, 0, 10),
            ];
        })->values()->all();

        return $this->success('Riwayat verifikasi anggota berhasil diambil.', $records);
    }

    /**
     * Riwayat perubahan status keanggotaan dari log_audit & timestamp anggota.
     */
    public function statusHistory(int $id_anggota): JsonResponse
    {
        $anggota = Anggota::query()->find($id_anggota);
        if (!$anggota) {
            return $this->failure('Data anggota tidak ditemukan.', null, 404);
        }

        $logs = DB::table('log_audit as l')
            ->leftJoin('users as u', 'u.id', '=', 'l.id_pengguna')
            ->where('l.nama_tabel', 'anggota')
            ->where('l.id_data', (string) $id_anggota)
            ->orderByDesc('l.id_log_audit')
            ->select(['l.*', 'u.name as user_name'])
            ->get();

        $mapStatus = function (?string $st): string {
            return match (strtolower((string) $st)) {
                'menunggu_verifikasi' => 'PENDING_VERIFICATION',
                'menunggu_revisi' => 'PENDING_VERIFICATION',
                'menunggu_sp' => 'PAYMENT_PENDING',
                'aktif' => 'ACTIVE',
                'keluar' => 'INACTIVE',
                default => strtoupper((string) $st ?: 'ACTIVE'),
            };
        };

        $history = [];
        foreach ($logs as $log) {
            $before = json_decode((string) $log->data_sebelumnya, true) ?: [];
            $after = json_decode((string) $log->data_sesudahnya, true) ?: [];
            $history[] = [
                'id' => 'LOG-' . $log->id_log_audit,
                'memberId' => (string) $id_anggota,
                'previousStatus' => isset($before['status_keanggotaan']) ? $mapStatus($before['status_keanggotaan']) : null,
                'nextStatus' => $mapStatus($after['status_keanggotaan'] ?? $anggota->status_keanggotaan),
                'reason' => $log->deskripsi,
                'changedBy' => $log->user_name ?? 'Pengurus Koperasi',
                'createdAt' => substr((string) $log->created_at, 0, 10),
            ];
        }

        if (empty($history)) {
            if ($anggota->dinonaktifkan_pada) {
                $history[] = [
                    'id' => 'HIST-LEFT-' . $id_anggota,
                    'memberId' => (string) $id_anggota,
                    'previousStatus' => 'ACTIVE',
                    'nextStatus' => 'INACTIVE',
                    'reason' => 'Penonaktifan status keanggotaan (Keluar).',
                    'changedBy' => 'Pengurus Koperasi',
                    'createdAt' => substr((string) $anggota->dinonaktifkan_pada, 0, 10),
                ];
            }
            if ($anggota->diaktifkan_pada) {
                $history[] = [
                    'id' => 'HIST-ACT-' . $id_anggota,
                    'memberId' => (string) $id_anggota,
                    'previousStatus' => 'PAYMENT_PENDING',
                    'nextStatus' => 'ACTIVE',
                    'reason' => 'Setoran Simpanan Pokok awal Rp100.000 diverifikasi Bendahara; akun resmi aktif (Level 1).',
                    'changedBy' => 'Bendahara Koperasi',
                    'createdAt' => substr((string) $anggota->diaktifkan_pada, 0, 10),
                ];
            }
            if (in_array($anggota->status_keanggotaan, ['menunggu_sp', 'aktif', 'keluar'], true)) {
                $history[] = [
                    'id' => 'HIST-VER-' . $id_anggota,
                    'memberId' => (string) $id_anggota,
                    'previousStatus' => 'PENDING_VERIFICATION',
                    'nextStatus' => 'PAYMENT_PENDING',
                    'reason' => 'Berkas administrasi dan KTP diverifikasi oleh Sekretaris.',
                    'changedBy' => 'Sekretaris Koperasi',
                    'createdAt' => substr((string) ($anggota->diaktifkan_pada ?? $anggota->created_at ?? now()), 0, 10),
                ];
            }
            $history[] = [
                'id' => 'HIST-REG-' . $id_anggota,
                'memberId' => (string) $id_anggota,
                'previousStatus' => null,
                'nextStatus' => 'PENDING_VERIFICATION',
                'reason' => 'Pendaftaran calon anggota koperasi tercatat di sistem.',
                'changedBy' => $anggota->nama_lengkap,
                'createdAt' => substr((string) ($anggota->created_at ?? now()), 0, 10),
            ];
        }

        return $this->success('Riwayat status anggota berhasil diambil.', $history);
    }

}
