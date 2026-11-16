<?php

namespace App\Http\Controllers\Simpanan;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Simpanan\Simpanan;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\Sistem\Peran;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\KeuanganService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class TransaksiSimpananController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 50), 1), 200);

            $query = TransaksiSimpanan::query()
                ->with([
                    'simpanan.jenisSimpanan',
                    'anggota.pengguna.peran',
                    'transaksiKeuangan.akunKasTujuan',
                    'transaksiKeuangan.akunKasAsal',
                ]);

            $currentUser = auth('api')->user() ?? $request->user('api');
            $role = $this->getUserRole($currentUser);
            $isPengelola = $this->isPengelola($role);

            // Jika role non-pengurus (anggota / calon_anggota), otomatis kunci hanya data miliknya
            if (!$isPengelola) {
                $idAnggota = $this->getIdAnggota($currentUser);
                if ($idAnggota) {
                    $query->where('id_anggota', $idAnggota);
                } else {
                    $query->whereRaw('1 = 0');
                }
            } else {
                // Jika pengurus memilih filter "saya" atau "my"
                if ($request->boolean('saya') || $request->boolean('my')) {
                    $myId = $this->getIdAnggota($currentUser);
                    $query->where('id_anggota', $myId ?: -1);
                } else {
                    $memberId = $request->query('memberId') ?? $request->query('id_anggota');
                    if ($memberId) {
                        $query->where('id_anggota', (int) $memberId);
                    }
                }
            }

            $type = $request->query('type') ?? $request->query('kode');
            if ($type) {
                $query->whereHas('simpanan.jenisSimpanan', function ($q) use ($type) {
                    $q->whereRaw('UPPER(kode) = ?', [strtoupper((string) $type)])
                      ->orWhere('id_jenis_simpanan', is_numeric($type) ? (int) $type : -1);
                });
            }

            if ($request->filled('from')) {
                $query->whereDate('tanggal_pembayaran', '>=', (string) $request->query('from'));
            }

            if ($request->filled('to')) {
                $query->whereDate('tanggal_pembayaran', '<=', (string) $request->query('to'));
            }

            $items = $query
                ->orderBy('id_transaksi_simpanan', 'desc')
                ->paginate($perPage);

            return $this->success('Data transaksi simpanan berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data transaksi simpanan.', $e);
        }
    }

    /**
     * Endpoint khusus transaksi simpanan anggota login.
     */
    public function saya(Request $request): JsonResponse
    {
        $currentUser = auth('api')->user() ?? $request->user('api');
        $idAnggota = $this->getIdAnggota($currentUser);
        $request->merge(['id_anggota' => $idAnggota ?: -1]);
        return $this->index($request);
    }

    /**
     * Normalisasi payload request (mendukung format FE maupun BE) dan simpan transaksi simpanan.
     */
    public function store(Request $request): JsonResponse
    {
        try {
            return $this->processStoreSimpanan($request, false);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data transaksi simpanan.', $e);
        }
    }

    /**
     * Endpoint khusus ajuan Simpanan Pokok awal oleh calon anggota (status menunggu).
     */
    public function storeAnggotaMenungguSp(Request $request): JsonResponse
    {
        try {
            return $this->processStoreSimpanan($request, true);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data transaksi simpanan.', $e);
        }
    }

    /**
     * Alias untuk kompatibilitas route POST /api/transaksi-simpanan-pending.
     */
    public function storeAnggotaPending(Request $request): JsonResponse
    {
        return $this->storeAnggotaMenungguSp($request);
    }

    private function processStoreSimpanan(Request $request, bool $forcePendingSp): JsonResponse
    {
        $currentUser = auth('api')->user();
        $roleName = '';
        if ($currentUser) {
            $roleName = strtolower(trim($currentUser->peran?->nama ?? ''));
            if (!$roleName && $currentUser->id_peran) {
                $peran = Peran::find($currentUser->id_peran);
                $roleName = strtolower(trim($peran?->nama ?? ''));
            }
        }

        $isPengurus = in_array($roleName, ['admin', 'bendahara', 'ketua', 'sekretaris'], true);

        // Jika bukan pengurus, pastikan hanya dapat membuat transaksi untuk akun sendiri (BUG-011)
        if (!$isPengurus) {
            $userAnggota = $currentUser?->anggota;
            if (!$userAnggota) {
                return $this->failure('Profil keanggotaan Anda belum terdaftar.', null, 403);
            }
            $idAnggota = $userAnggota->id_anggota;
        } else {
            $idAnggota = $request->input('id_anggota') ?? $request->input('memberId');
        }

        $idSimpanan = $request->input('id_simpanan') ?? $request->input('savingsAccountId');
        $idJenisSimpanan = $request->input('id_jenis_simpanan') ?? $request->input('savingsTypeId');
        $tipeInput = trim((string) ($request->input('tipe') ?? $request->input('type') ?? ''));
        if ($forcePendingSp && $tipeInput === '' && !$idJenisSimpanan) {
            $tipeInput = 'POKOK';
        }

        $nominalInput = $request->input('nominal') ?? $request->input('amount');
        if ($forcePendingSp && ($nominalInput === null || $nominalInput === '' || (float) $nominalInput <= 0)) {
            $nominalInput = 100000;
        }

        $tanggalPembayaran = $request->input('tanggal_pembayaran')
            ?? $request->input('transactionDate')
            ?? now()->toDateString();

        $metodePembayaran = strtoupper(trim((string) (
            $request->input('metode_pembayaran')
            ?? $request->input('method')
            ?? $request->input('paymentMethod')
            ?? 'TUNAI'
        )));

        $jenisTransaksi = strtolower(trim((string) (
            $request->input('jenis_transaksi')
            ?? $request->input('transactionType')
            ?? 'setor'
        )));
        if (!in_array($jenisTransaksi, ['setor', 'tarik'], true)) {
            $jenisTransaksi = 'setor';
        }

        $catatan = $request->input('catatan') ?? $request->input('notes');
        $periode = $request->input('periode') ?? $request->input('period');
        $idAkunKasBank = $request->input('id_akun_kas_bank') ?? $request->input('cashAccountId');
        $idAkunKasBank = $idAkunKasBank ? (int) $idAkunKasBank : null;

        // Penentuan status transaksi:
        // - Jika dari sisi calon_anggota / anggota (atau endpoint pending SP) -> wajib 'menunggu'
        // - Jika dari sisi pengurus (input manual / offline di kantor) -> otomatis 'diterima' kecuali diminta 'menunggu'
        $requestedStatus = strtolower(trim((string) ($request->input('status') ?? '')));
        if ($forcePendingSp || !$isPengurus) {
            $statusFinal = 'menunggu';
        } else {
            $statusFinal = in_array($requestedStatus, ['menunggu', 'diterima', 'ditolak'], true)
                ? $requestedStatus
                : 'diterima';
        }

        // Tangani upload file bukti_pembayaran jika ada
        $buktiPembayaran = null;
        if ($request->hasFile('bukti_pembayaran')) {
            $file = $request->file('bukti_pembayaran');
            $path = $file->store('bukti_simpanan', 'public');
            $buktiPembayaran = Storage::disk('public')->url($path);
        } else {
            $rawBukti = $request->input('bukti_pembayaran') ?? $request->input('proofImage');
            if (is_string($rawBukti) && !empty($rawBukti)) {
                if (str_starts_with($rawBukti, 'data:image')) {
                    $compressed = \App\Services\ImageCompressionService::compressAndSave($rawBukti, 'bukti_simpanan', 1200, 1200, 80);
                    $buktiPembayaran = $compressed ?: null;
                } else {
                    $buktiPembayaran = substr($rawBukti, 0, 255);
                }
            }
        }

        $request->merge([
            'id_anggota' => $idAnggota ? (int) $idAnggota : null,
            'nominal' => $nominalInput,
            'tanggal_pembayaran' => $tanggalPembayaran,
            'metode_pembayaran' => $metodePembayaran,
            'jenis_transaksi' => $jenisTransaksi,
            'status' => $statusFinal,
            'catatan' => $catatan,
            'periode' => $periode,
        ]);

        $validated = $request->validate([
            'id_anggota' => ['required', 'integer', 'exists:anggota,id_anggota'],
            'nominal' => ['required', 'numeric', 'gt:0'],
            'tanggal_pembayaran' => ['required', 'date'],
            'metode_pembayaran' => ['required', 'string', 'max:50'],
            'jenis_transaksi' => ['required', 'string', Rule::in(['setor', 'tarik'])],
            'periode' => ['nullable', 'string', 'max:7'],
            'status' => ['required', 'string', Rule::in(['menunggu', 'diterima', 'ditolak'])],
            'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
            'dicatat_oleh' => ['nullable', 'integer', 'exists:users,id'],
            'catatan' => ['nullable', 'string'],
        ]);

        $pencatatId = $validated['dicatat_oleh'] ?? ($currentUser ? $currentUser->id : null);

        $item = DB::transaction(function () use (
            $validated,
            $idSimpanan,
            $idJenisSimpanan,
            $tipeInput,
            $buktiPembayaran,
            $pencatatId,
            $idAkunKasBank,
            $currentUser,
            $request
        ) {
            $anggota = Anggota::query()->lockForUpdate()->findOrFail($validated['id_anggota']);

            // Cari atau buat akun rekening Simpanan secara dinamis dari tabel jenis_simpanan
            $simpananAkun = null;
            if ($idSimpanan && (int) $idSimpanan > 0) {
                $simpananAkun = Simpanan::query()->lockForUpdate()->find((int) $idSimpanan);
            }

            if (!$simpananAkun) {
                $jenis = null;
                if ($idJenisSimpanan && (int) $idJenisSimpanan > 0) {
                    $jenis = JenisSimpanan::find((int) $idJenisSimpanan);
                }
                if (!$jenis && $tipeInput !== '') {
                    $jenis = JenisSimpanan::whereRaw('UPPER(kode) = ?', [strtoupper($tipeInput)])
                        ->orWhereRaw('LOWER(nama) = ?', [strtolower($tipeInput)])
                        ->orWhere('id_jenis_simpanan', is_numeric($tipeInput) ? (int) $tipeInput : -1)
                        ->first();
                }
                if (!$jenis) {
                    throw ValidationException::withMessages([
                        'id_jenis_simpanan' => ['Jenis simpanan tidak ditemukan di sistem.'],
                    ]);
                }

                $isPokok = strtoupper(trim($jenis->kode ?? '')) === 'POKOK';
                $prefix = \App\Services\NomorUnikService::generateNomorRekeningSimpanan($anggota->id_anggota, $jenis->kode);
                $targetPokokDinamis = (float) ($jenis->nominal_standar ?: 1000000.0);

                $simpananAkun = Simpanan::firstOrCreate(
                    [
                        'id_anggota' => $anggota->id_anggota,
                        'id_jenis_simpanan' => $jenis->id_jenis_simpanan,
                    ],
                    [
                        'nomor_rekening_simpanan' => $prefix,
                        'target_simpanan' => $isPokok ? $targetPokokDinamis : null,
                        'tanggal_dibuka' => now()->toDateString(),
                        'status' => 'aktif',
                    ]
                );

                $simpananAkun = Simpanan::query()->lockForUpdate()->find($simpananAkun->id_simpanan);
            }

            $simpananAkun->loadMissing('jenisSimpanan');
            $kodeJenis = strtoupper(trim($simpananAkun->jenisSimpanan->kode ?? ''));
            $nominal = (float) $validated['nominal'];

            // Validasi status keanggotaan sebelum membuat transaksi simpanan (AC-06 / Iterasi 2.8)
            if (in_array($anggota->status_keanggotaan, ['menunggu_verifikasi', 'menunggu_revisi', 'keluar'], true)) {
                throw ValidationException::withMessages([
                    'id_anggota' => ["Anggota dengan status '{$anggota->status_keanggotaan}' belum berhak melakukan transaksi simpanan."],
                ]);
            }

            if ($anggota->status_keanggotaan === 'menunggu_sp' && $kodeJenis !== 'POKOK') {
                throw ValidationException::withMessages([
                    'id_jenis_simpanan' => ['Calon anggota yang berstatus menunggu_sp hanya dapat melakukan setoran Simpanan Pokok awal.'],
                ]);
            }

            // Pembulatan ke kelipatan 500 perak (contoh: 1.000.010 atau 1.000.000,10 dibulatkan menjadi 1.000.000)
            $nominalDibulatkan = round($nominal / 500.0) * 500.0;
            if ($nominalDibulatkan < 500.0) {
                throw ValidationException::withMessages([
                    'nominal' => ['Nominal transaksi simpanan minimal adalah Rp 500 dengan pembulatan kelipatan Rp 500.'],
                ]);
            }
            $nominal = $nominalDibulatkan;
            $validated['nominal'] = $nominal;

            // Validasi anti-duplikasi periode Simpanan Wajib (BUG-021 / Iterasi 3.7)
            if ($kodeJenis === 'WAJIB' && $validated['jenis_transaksi'] === 'setor' && !empty($validated['periode'])) {
                $duplicateWajib = TransaksiSimpanan::where('id_simpanan', $simpananAkun->id_simpanan)
                    ->where('jenis_transaksi', 'setor')
                    ->where('periode', $validated['periode'])
                    ->where('status', '!=', 'ditolak')
                    ->exists();
                if ($duplicateWajib) {
                    throw ValidationException::withMessages([
                        'periode' => ["Setoran Simpanan Wajib untuk periode {$validated['periode']} sudah tercatat atau sedang menunggu verifikasi."],
                    ]);
                }
            }

            // Validasi aturan Simpanan Pokok (Anti-Overpay berbasis target dinamis dari database)
            if ($kodeJenis === 'POKOK' && $validated['jenis_transaksi'] === 'setor') {
                $targetSp = (float) ($simpananAkun->target_simpanan ?: ($simpananAkun->jenisSimpanan->nominal_standar ?: 1000000.0));
                if ($targetSp <= 0) {
                    $targetSp = 1000000.0;
                }

                $spTerverifikasi = (float) TransaksiSimpanan::where('id_simpanan', $simpananAkun->id_simpanan)
                    ->where('jenis_transaksi', 'setor')
                    ->where('status', 'diterima')
                    ->sum('nominal');

                $spMenunggu = (float) TransaksiSimpanan::where('id_simpanan', $simpananAkun->id_simpanan)
                    ->where('jenis_transaksi', 'setor')
                    ->where('status', 'menunggu')
                    ->sum('nominal');

                $batasMaksimal = max(0.0, $targetSp - ($spTerverifikasi + $spMenunggu));

                if ($batasMaksimal <= 0) {
                    throw ValidationException::withMessages([
                        'nominal' => ['Kewajiban Simpanan Pokok sebesar Rp' . number_format($targetSp, 0, ',', '.') . ' sudah terpenuhi atau sedang dalam antrean verifikasi.'],
                    ]);
                }

                // Minimal setoran SP: Rp 100.000 untuk setoran awal calon anggota, atau Rp 5.000 untuk cicilan pelunasan
                $minSpSetoran = ($spTerverifikasi <= 0 && $anggota->status_keanggotaan === 'menunggu_sp')
                    ? min(100000.0, $batasMaksimal)
                    : min(5000.0, $batasMaksimal);

                if ($nominal < $minSpSetoran) {
                    throw ValidationException::withMessages([
                        'nominal' => ['Nominal setoran Simpanan Pokok minimal adalah Rp' . number_format($minSpSetoran, 0, ',', '.') . ' dengan kelipatan Rp 500.'],
                    ]);
                }

                if ($nominal > $batasMaksimal) {
                    throw ValidationException::withMessages([
                        'nominal' => ['Nominal setoran Simpanan Pokok melebihi sisa batas maksimal Rp' . number_format($batasMaksimal, 0, ',', '.')],
                    ]);
                }
            }

            // Validasi minimal setoran jenis simpanan (non-POKOK) menggunakan bcmath
            $minSetoranJenis = (float) ($simpananAkun->jenisSimpanan->minimal_setoran ?? 1000.0);
            if ($validated['jenis_transaksi'] === 'setor' && $kodeJenis !== 'POKOK' && $minSetoranJenis > 0) {
                if (bccomp((string) $nominal, (string) $minSetoranJenis, 2) < 0) {
                    throw ValidationException::withMessages([
                        'nominal' => ['Nominal setoran minimal untuk ' . ($simpananAkun->jenisSimpanan->nama ?? 'simpanan ini') . ' adalah Rp' . number_format($minSetoranJenis, 0, ',', '.')],
                    ]);
                }
            }

            // Validasi aturan boleh ditarik dan saldo mencukupi apabila jenis_transaksi === 'tarik'
            if ($validated['jenis_transaksi'] === 'tarik') {
                $bisaDitarik = (bool) ($simpananAkun->jenisSimpanan->bisa_ditarik ?? false);
                if (!$bisaDitarik) {
                    throw ValidationException::withMessages([
                        'jenis_transaksi' => ['Jenis simpanan ' . ($simpananAkun->jenisSimpanan->nama ?? 'ini') . ' tidak dapat ditarik sesuai ketentuan AD/ART koperasi.'],
                    ]);
                }

                $totalSetor = (float) TransaksiSimpanan::where('id_simpanan', $simpananAkun->id_simpanan)
                    ->where('jenis_transaksi', 'setor')
                    ->where('status', 'diterima')
                    ->sum('nominal');

                $totalTarikDiterima = (float) TransaksiSimpanan::where('id_simpanan', $simpananAkun->id_simpanan)
                    ->where('jenis_transaksi', 'tarik')
                    ->where('status', 'diterima')
                    ->sum('nominal');

                $totalTarikMenunggu = (float) TransaksiSimpanan::where('id_simpanan', $simpananAkun->id_simpanan)
                    ->where('jenis_transaksi', 'tarik')
                    ->where('status', 'menunggu')
                    ->sum('nominal');

                $saldoTersedia = max(0.0, $totalSetor - $totalTarikDiterima - $totalTarikMenunggu);
                if (bccomp((string) $nominal, (string) $saldoTersedia, 2) > 0) {
                    throw ValidationException::withMessages([
                        'nominal' => ['Saldo ' . ($simpananAkun->jenisSimpanan->nama ?? 'simpanan') . ' yang tersedia tidak mencukupi untuk penarikan. Saldo tersedia (setelah dikurangi antrean penarikan): Rp' . number_format($saldoTersedia, 0, ',', '.')],
                    ]);
                }
            }

            $trxData = [
                'id_simpanan' => $simpananAkun->id_simpanan,
                'id_anggota' => $anggota->id_anggota,
                'nominal' => $nominal,
                'tanggal_pembayaran' => $validated['tanggal_pembayaran'],
                'metode_pembayaran' => $validated['metode_pembayaran'],
                'bukti_pembayaran' => $buktiPembayaran,
                'periode' => $validated['periode'] ?? null,
                'jenis_transaksi' => $validated['jenis_transaksi'],
                'status' => $validated['status'],
                'dicatat_oleh' => $pencatatId,
                'catatan' => $validated['catatan'] ?? null,
            ];

            try {
                $trx = TransaksiSimpanan::query()->create($trxData);
            } catch (\Illuminate\Database\QueryException $e) {
                if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'transaksi_simpanan_pkey')) {
                    \App\Services\NomorUnikService::syncSequence('transaksi_simpanan', 'id_transaksi_simpanan');
                    $trx = TransaksiSimpanan::query()->create($trxData);
                } else {
                    throw $e;
                }
            }

            // Jika status langsung diterima (input manual oleh pengurus), catat ke keuangan & cek aktivasi anggota
            if ($trx->status === 'diterima') {
                KeuanganService::recordSimpanan($trx, $pencatatId, $idAkunKasBank);

                if ($kodeJenis === 'POKOK' && $trx->jenis_transaksi === 'setor') {
                    $this->checkAndActivateMemberAfterSp($anggota, $currentUser, $request);
                }
            }

            return $trx;
        });

        return $this->success(
            $item->status === 'diterima'
                ? 'Transaksi simpanan berhasil dicatat dan dibukukan ke sistem keuangan.'
                : 'Pengajuan transaksi simpanan berhasil dikirim dan menunggu verifikasi Bendahara/Ketua.',
            $item->fresh()->load(['simpanan.jenisSimpanan', 'anggota.pengguna.peran', 'transaksiKeuangan']),
            201
        );
    }

    public function show(int $id_transaksi_simpanan): JsonResponse
    {
        try {
            $item = TransaksiSimpanan::query()
                ->with(['simpanan.jenisSimpanan', 'anggota.pengguna.peran', 'transaksiKeuangan'])
                ->find($id_transaksi_simpanan);
            if (!$item) {
                return $this->failure('Data transaksi simpanan tidak ditemukan.', null, 404);
            }

            $currentUser = auth('api')->user() ?? request()->user('api');
            $role = $this->getUserRole($currentUser);
            if (!$this->isPengelola($role)) {
                $idAnggota = $this->getIdAnggota($currentUser);
                if ((int) $item->id_anggota !== (int) $idAnggota) {
                    return $this->failure('Anda tidak memiliki akses ke transaksi simpanan ini.', null, 403);
                }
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
            $currentUser = auth('api')->user();
            if ($currentUser) {
                $roleName = strtolower(trim($currentUser->peran?->nama ?? ''));
                if (!$roleName && $currentUser->id_peran) {
                    $peran = Peran::find($currentUser->id_peran);
                    $roleName = strtolower(trim($peran?->nama ?? ''));
                }
                if (!in_array($roleName, ['bendahara', 'ketua', 'admin'], true)) {
                    return $this->failure('Hanya Bendahara, Ketua, atau Admin yang berhak memverifikasi atau mengubah status transaksi simpanan.', null, 403);
                }
            }

            $item = TransaksiSimpanan::query()->find($id_transaksi_simpanan);
            if (!$item) {
                return $this->failure('Data transaksi simpanan tidak ditemukan.', null, 404);
            }

            $validated = $request->validate([
                'id_simpanan' => ['sometimes', 'integer', 'exists:simpanan,id_simpanan'],
                'id_anggota' => ['sometimes', 'integer', 'exists:anggota,id_anggota'],
                'nominal' => ['sometimes', 'numeric', 'gt:0'],
                'tanggal_pembayaran' => ['sometimes', 'date'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'bukti_pembayaran' => ['nullable'],
                'periode' => ['nullable', 'string', 'max:7'],
                'jenis_transaksi' => ['sometimes', 'string', Rule::in(['setor', 'tarik'])],
                'status' => ['sometimes', 'string', Rule::in(['menunggu', 'diterima', 'ditolak', 'confirmed', 'terverifikasi'])],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan'],
                'id_akun_kas_bank' => ['nullable', 'integer', 'exists:akun_kas_bank,id_akun_kas_bank'],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'catatan' => ['nullable', 'string'],
            ]);

            if ($request->hasFile('bukti_pembayaran')) {
                $path = $request->file('bukti_pembayaran')->store('bukti_simpanan', 'public');
                $validated['bukti_pembayaran'] = Storage::disk('public')->url($path);
            } elseif ($request->filled('bukti_pembayaran') || $request->filled('proofImage')) {
                $rawBukti = $request->input('bukti_pembayaran') ?? $request->input('proofImage');
                if (is_string($rawBukti) && !empty($rawBukti)) {
                    if (str_starts_with($rawBukti, 'data:image')) {
                        $validated['bukti_pembayaran'] = \App\Services\ImageCompressionService::compressAndSave($rawBukti, 'bukti_simpanan', 1200, 1200, 80);
                    } else {
                        $validated['bukti_pembayaran'] = substr($rawBukti, 0, 255);
                    }
                }
            }

            if (isset($validated['status']) && in_array(strtolower($validated['status']), ['confirmed', 'terverifikasi'], true)) {
                $validated['status'] = 'diterima';
            }

            $idAkunKasBank = isset($validated['id_akun_kas_bank']) ? (int) $validated['id_akun_kas_bank'] : null;
            unset($validated['id_akun_kas_bank']);

            // Validasi kekebalan data finansial jika sudah dibukukan ke kas (BUG-005)
            if ($item->id_transaksi_keuangan && $item->status === 'diterima') {
                $financialFields = ['nominal', 'id_anggota', 'id_simpanan', 'jenis_transaksi'];
                foreach ($financialFields as $field) {
                    if (array_key_exists($field, $validated) && (string) $validated[$field] !== (string) $item->{$field}) {
                        return $this->failure(
                            "Field '{$field}' tidak dapat diubah pada transaksi simpanan yang sudah diterima dan dibukukan ke kas.",
                            null,
                            422
                        );
                    }
                }
            }

            DB::transaction(function () use ($item, $validated, $currentUser, $idAkunKasBank, $request, $id_transaksi_simpanan) {
                // Lock baris transaksi simpanan untuk idempotensi concurrency (BUG-016)
                $lockedItem = TransaksiSimpanan::query()->lockForUpdate()->findOrFail($id_transaksi_simpanan);
                $statusSebelumnya = $lockedItem->status;

                $statusDiterima = isset($validated['status']) && strtolower($validated['status']) === 'diterima';
                $statusDitolak = isset($validated['status']) && strtolower($validated['status']) === 'ditolak';

                // Pembatalan transaksi yang sebelumnya sudah diterima (BUG-005 / AC-07 / Iterasi 3.5)
                if ($statusSebelumnya === 'diterima' && $statusDitolak) {
                    $alasanBatal = trim((string) ($validated['catatan'] ?? $request->input('reason') ?? ''));
                    if ($alasanBatal === '') {
                        throw ValidationException::withMessages([
                            'catatan' => ['Alasan pembatalan (catatan) wajib diisi saat membatalkan transaksi simpanan yang sudah diterima.'],
                        ]);
                    }
                    $validated['catatan'] = $alasanBatal;

                    if ($lockedItem->id_transaksi_keuangan) {
                        \App\Models\Keuangan\TransaksiKeuangan::where('id_transaksi_keuangan', $lockedItem->id_transaksi_keuangan)
                            ->update([
                                'status' => 'dibatalkan',
                                'catatan' => trim(($lockedItem->catatan ? $lockedItem->catatan . ' | ' : '') . 'Dibatalkan: ' . $alasanBatal),
                            ]);

                        \App\Models\Akuntansi\JurnalUmum::where('id_transaksi_keuangan', $lockedItem->id_transaksi_keuangan)
                            ->update(['status' => 'CANCELLED']);
                    }

                    AuditLogService::record(
                        'BATALKAN_TRANSAKSI_SIMPANAN',
                        'simpanan',
                        'transaksi_simpanan',
                        $lockedItem->id_transaksi_simpanan,
                        "Membatalkan transaksi simpanan #{$lockedItem->id_transaksi_simpanan}: {$alasanBatal}",
                        ['status' => $statusSebelumnya, 'id_transaksi_keuangan' => $lockedItem->id_transaksi_keuangan],
                        ['status' => 'ditolak', 'catatan' => $alasanBatal],
                        $currentUser,
                        $request
                    );
                }

                // Jika menyetujui transaksi TARIK, pastikan saldo simpanan anggota mencukupi (BUG-014)
                if ($statusDiterima && $lockedItem->jenis_transaksi === 'tarik') {
                    $saldoSimpanan = (float) TransaksiSimpanan::where('id_simpanan', $lockedItem->id_simpanan)
                        ->where('status', 'diterima')
                        ->where('id_transaksi_simpanan', '!=', $lockedItem->id_transaksi_simpanan)
                        ->selectRaw("COALESCE(SUM(CASE WHEN jenis_transaksi = 'setor' THEN nominal ELSE -nominal END), 0) as saldo")
                        ->value('saldo');
                    if ((float) $lockedItem->nominal > $saldoSimpanan) {
                        throw ValidationException::withMessages([
                            'nominal' => ["Penarikan sebesar Rp " . number_format($lockedItem->nominal, 0, ',', '.') . " tidak dapat disetujui karena melebihi saldo simpanan saat ini (Rp " . number_format($saldoSimpanan, 0, ',', '.') . ")."],
                        ]);
                    }
                }

                $lockedItem->fill($validated);
                $lockedItem->save();
                $lockedItem->load('simpanan.jenisSimpanan');

                if ($statusDiterima && !$lockedItem->id_transaksi_keuangan) {
                    KeuanganService::recordSimpanan(
                        $lockedItem,
                        $currentUser ? $currentUser->id : $lockedItem->dicatat_oleh,
                        $idAkunKasBank
                    );
                }

                if (
                    $statusDiterima &&
                    strtoupper(trim($lockedItem->simpanan->jenisSimpanan->kode ?? '')) === 'POKOK'
                ) {
                    $anggota = Anggota::query()->lockForUpdate()->find($lockedItem->id_anggota);
                    if ($anggota) {
                        $this->checkAndActivateMemberAfterSp($anggota, $currentUser, $request);
                    }
                }
            });

            return $this->success(
                'Data transaksi simpanan berhasil diperbarui.',
                $item->fresh()->load(['simpanan.jenisSimpanan', 'anggota.pengguna.peran', 'transaksiKeuangan'])
            );
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data transaksi simpanan.', $e);
        }
    }

    /**
     * Aktifkan anggota (status -> aktif, role user -> anggota) apabila status sebelumnya menunggu_sp
     * dan total Simpanan Pokok terverifikasi telah mencapai minimal Rp 100.000.
     */
    private function checkAndActivateMemberAfterSp(Anggota $anggota, ?User $actor, Request $request): void
    {
        $anggota->refresh();
        if (
            $anggota->status_keanggotaan === 'menunggu_sp' &&
            $anggota->total_simpanan_pokok >= 100000
        ) {
            $statusLama = $anggota->status_keanggotaan;
            $anggota->status_keanggotaan = 'aktif';
            if (!$anggota->diaktifkan_pada) {
                $anggota->diaktifkan_pada = now();
            }
            if (empty($anggota->nomor_anggota) || str_starts_with($anggota->nomor_anggota, 'REG-')) {
                $anggota->nomor_anggota = \App\Services\NomorUnikService::generateNomorAnggota($anggota->id_anggota);
            }
            $anggota->save();

            // Ubah role user dari calon_anggota menjadi anggota
            $user = User::query()->find($anggota->id_pengguna);
            if ($user) {
                $user->id_peran = Peran::idByName('anggota', 3);
                $user->save();
            }

            AuditLogService::record(
                'AKTIVASI_ANGGOTA_SP',
                'simpanan',
                'anggota',
                $anggota->id_anggota,
                'Aktivasi otomatis keanggotaan & perubahan role menjadi anggota setelah Simpanan Pokok >= Rp 100.000 diterima.',
                ['status_keanggotaan' => $statusLama],
                [
                    'status_keanggotaan' => 'aktif',
                    'nomor_anggota' => $anggota->nomor_anggota,
                    'role' => 'anggota',
                    'total_simpanan_pokok' => $anggota->total_simpanan_pokok,
                ],
                $actor,
                $request
            );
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

    /**
     * Mengambil nama peran (role) dari user saat ini.
     */
    private function getUserRole($user): string
    {
        if (!$user) {
            return '';
        }

        $role = $user->peran?->nama;
        if (!$role && $user->id_peran) {
            $role = DB::table('peran')->where('id_peran', $user->id_peran)->value('nama');
        }

        return is_string($role) ? strtolower(trim($role)) : '';
    }

    /**
     * Memeriksa apakah peran termasuk pengelola/pengurus yang berhak mengakses seluruh data.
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
     * Mengambil id_anggota yang terasosiasi dengan user login.
     */
    private function getIdAnggota($user): ?int
    {
        if (!$user) {
            return null;
        }

        $anggota = $user->anggota;
        if (!$anggota) {
            $anggota = DB::table('anggota')->where('id_pengguna', $user->id)->first();
        }

        return $anggota ? (int) $anggota->id_anggota : null;
    }
}
