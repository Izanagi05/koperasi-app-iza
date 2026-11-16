<?php

namespace App\Http\Controllers\Pinjaman;

use App\Http\Controllers\Controller;
use App\Models\Pinjaman\PembayaranPinjaman;
use App\Models\Pinjaman\Pinjaman;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class PembayaranPinjamanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = min(max((int) $request->query('per_page', 15), 1), 100);
            $currentUser = auth('api')->user();
            $roleName = strtolower(trim($currentUser?->peran?->nama ?? ''));
            $isPengelola = in_array($roleName, ['admin', 'bendahara', 'ketua', 'pengawas'], true);

            $query = PembayaranPinjaman::query()
                ->with(['pinjaman.anggota'])
                ->orderBy('id_pembayaran_pinjaman', 'desc');

            if (!$isPengelola && $currentUser) {
                $idAnggota = $currentUser->anggota?->id_anggota;
                $query->whereHas('pinjaman', function ($q) use ($idAnggota) {
                    $q->where('id_anggota', $idAnggota ?: 0);
                });
            }

            $items = $query->paginate($perPage);
            return $this->success('Data pembayaran pinjaman berhasil diambil.', $items);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data pembayaran pinjaman.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $user = auth('api')->user();

            // Normalisasi payload camelCase dari FE ke snake_case BE
            $mergeData = [];
            if (!$request->filled('id_pinjaman') && $request->filled('loanId')) {
                $mergeData['id_pinjaman'] = (int) $request->input('loanId');
            }
            if (!$request->filled('id_angsuran') && $request->filled('installmentId')) {
                $mergeData['id_angsuran'] = (int) $request->input('installmentId');
            }
            if (!$request->filled('nominal') && $request->filled('amount')) {
                $mergeData['nominal'] = $request->input('amount');
            }
            if (!$request->filled('tanggal_pembayaran') && ($request->filled('date') || $request->filled('paymentDate'))) {
                $mergeData['tanggal_pembayaran'] = $request->input('date') ?? $request->input('paymentDate');
            }
            if (!$request->filled('metode_pembayaran') && ($request->filled('method') || $request->filled('paymentMethod'))) {
                $mergeData['metode_pembayaran'] = $request->input('method') ?? $request->input('paymentMethod');
            }
            if (!$request->filled('catatan') && $request->filled('notes')) {
                $mergeData['catatan'] = $request->input('notes');
            }
            if (!$request->filled('nomor_kwitansi')) {
                $mergeData['nomor_kwitansi'] = \App\Services\NomorUnikService::generateNomorKwitansiPembayaranPinjaman();
            }
            if (!empty($mergeData)) {
                $request->merge($mergeData);
            }

            $validated = $request->validate([
                'id_pinjaman' => ['required', 'integer', 'exists:pinjaman,id_pinjaman'],
                'id_angsuran' => ['nullable', 'integer', 'exists:angsuran_pinjaman,id_angsuran'],
                'nominal' => ['required', 'numeric', 'gt:0'],
                'tanggal_pembayaran' => ['required', 'date'],
                'metode_pembayaran' => ['required', 'string'],
                'nomor_kwitansi' => ['required', 'string', Rule::unique('pembayaran_pinjaman', 'nomor_kwitansi')],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_pinjaman', 'id_transaksi_keuangan')],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'diverifikasi_pada' => ['nullable', 'date'],
                'catatan' => ['nullable', 'string'],
            ]);

            // Validasi id_angsuran harus milik id_pinjaman terkait (BUG-018)
            if (!empty($validated['id_angsuran'])) {
                $angsuranCocok = DB::table('angsuran_pinjaman')
                    ->join('periode_pinjaman', 'angsuran_pinjaman.id_periode_pinjaman', '=', 'periode_pinjaman.id_periode_pinjaman')
                    ->where('periode_pinjaman.id_pinjaman', $validated['id_pinjaman'])
                    ->where('angsuran_pinjaman.id_angsuran', $validated['id_angsuran'])
                    ->exists();

                if (!$angsuranCocok) {
                    throw ValidationException::withMessages([
                        'id_angsuran' => ['Angsuran yang dipilih tidak sesuai dengan pinjaman ini.'],
                    ]);
                }
            }

            // Gunakan user login sebagai pencatat asli (BUG-018)
            $validated['dicatat_oleh'] = $user ? $user->id : ($validated['dicatat_oleh'] ?? 1);

            $item = DB::transaction(function () use ($validated, $user) {
                $pinjaman = Pinjaman::query()->lockForUpdate()->findOrFail($validated['id_pinjaman']);

                if (!in_array($pinjaman->status, ['aktif', 'disetujui'], true)) {
                    throw ValidationException::withMessages([
                        'id_pinjaman' => ["Pembayaran tidak dapat diproses karena pinjaman berstatus '{$pinjaman->status}'."],
                    ]);
                }

                $nominalBayar = (float) $validated['nominal'];

                // 1. Alokasikan pembayaran ke jadwal angsuran (BUG-003)
                $queryAngsuran = DB::table('angsuran_pinjaman')
                    ->join('periode_pinjaman', 'angsuran_pinjaman.id_periode_pinjaman', '=', 'periode_pinjaman.id_periode_pinjaman')
                    ->where('periode_pinjaman.id_pinjaman', $pinjaman->id_pinjaman)
                    ->where('angsuran_pinjaman.status', '!=', 'lunas')
                    ->select('angsuran_pinjaman.*')
                    ->orderBy('angsuran_pinjaman.tanggal_jatuh_tempo', 'asc')
                    ->orderBy('angsuran_pinjaman.nomor_angsuran', 'asc');

                $daftarAngsuran = $queryAngsuran->get();

                // Jika ada target id_angsuran spesifik, tempatkan di prioritas pertama
                if (!empty($validated['id_angsuran'])) {
                    $targetAngsuran = $daftarAngsuran->firstWhere('id_angsuran', $validated['id_angsuran']);
                    if ($targetAngsuran) {
                        $daftarAngsuran = collect([$targetAngsuran])->concat($daftarAngsuran->where('id_angsuran', '!=', $validated['id_angsuran']));
                    }
                }

                $sisaAlokasi = $nominalBayar;
                foreach ($daftarAngsuran as $angsuran) {
                    if ($sisaAlokasi <= 0) {
                        break;
                    }
                    $sisaTagihan = (float) $angsuran->sisa_tagihan;
                    $bayarPorsiIni = min($sisaAlokasi, $sisaTagihan);

                    $dibayarBaru = (float) $angsuran->jumlah_dibayar + $bayarPorsiIni;
                    $sisaTagihanBaru = max(0, (float) $angsuran->total_tagihan - $dibayarBaru);
                    $statusBaru = ($sisaTagihanBaru <= 0) ? 'lunas' : $angsuran->status;

                    DB::table('angsuran_pinjaman')
                        ->where('id_angsuran', $angsuran->id_angsuran)
                        ->update([
                            'jumlah_dibayar' => $dibayarBaru,
                            'sisa_tagihan' => $sisaTagihanBaru,
                            'status' => $statusBaru,
                            'updated_at' => now(),
                        ]);

                    $sisaAlokasi -= $bayarPorsiIni;
                }

                // 2. Kurangi sisa_pinjaman dan tandai lunas jika sudah 0 (BUG-003)
                $pinjaman->sisa_pinjaman = max(0, (float) $pinjaman->sisa_pinjaman - $nominalBayar);
                if ($pinjaman->sisa_pinjaman <= 0) {
                    $pinjaman->status = 'lunas';
                    $pinjaman->dilunasi_pada = now();
                }
                $pinjaman->diubah_oleh = $user ? $user->id : $pinjaman->diubah_oleh;
                $pinjaman->save();

                // 3. Simpan baris pembayaran_pinjaman
                try {
                    $pembayaran = PembayaranPinjaman::query()->create($validated);
                } catch (\Illuminate\Database\QueryException $e) {
                    if ($e->getCode() === '23505' && str_contains($e->getMessage(), 'pembayaran_pinjaman_pkey')) {
                        \App\Services\NomorUnikService::syncSequence('pembayaran_pinjaman', 'id_pembayaran_pinjaman');
                        $pembayaran = PembayaranPinjaman::query()->create($validated);
                    } else {
                        throw $e;
                    }
                }

                // 3b. Buat rincian komponen detail_pembayaran_pinjaman (pokok, jasa/administrasi) secara otomatis
                $pinjaman->loadMissing('jenisPinjaman');
                $persenJasa = (float) ($pinjaman->jenisPinjaman->persentase_jasa ?? 0);
                $biayaAdminMaster = (float) ($pinjaman->jenisPinjaman->biaya_administrasi ?? 0);
                $pokokPinjaman = (float) ($pinjaman->jumlah_pokok_disetujui ?: $pinjaman->jumlah_pokok_pengajuan ?: 0);

                $porsiJasa = 0.0;
                $porsiAdmin = 0.0;
                if ($persenJasa > 0 && $pokokPinjaman > 0) {
                    $jasaBulanan = round($pokokPinjaman * ($persenJasa / 100.0), 2);
                    $porsiJasa = min($jasaBulanan, round($nominalBayar * 0.25, 2));
                }
                if ($biayaAdminMaster > 0 && $nominalBayar > $biayaAdminMaster) {
                    $tenor = max(1, (int) ($pinjaman->tenor_bulan_disetujui ?: $pinjaman->tenor_bulan_diajukan ?: 1));
                    $periodeBulan = max(1, (int) ($pinjaman->jenisPinjaman->periode_biaya_bulan ?? 3));
                    $jumlahSiklus = max(1, (int) ceil($tenor / $periodeBulan));
                    $adminPerAngsuran = round(($biayaAdminMaster * $jumlahSiklus) / $tenor, 2);
                    $porsiAdmin = min($adminPerAngsuran, max(0.0, $nominalBayar - $porsiJasa));
                }
                $porsiPokok = max(0.0, round($nominalBayar - $porsiJasa - $porsiAdmin, 2));

                $komponenRows = [];
                if ($porsiPokok > 0) {
                    $komponenRows[] = [
                        'id_pembayaran_pinjaman' => $pembayaran->id_pembayaran_pinjaman,
                        'jenis_komponen' => 'pokok',
                        'nominal' => $porsiPokok,
                        'catatan' => 'Angsuran pokok pinjaman',
                    ];
                }
                if ($porsiJasa > 0) {
                    $komponenRows[] = [
                        'id_pembayaran_pinjaman' => $pembayaran->id_pembayaran_pinjaman,
                        'jenis_komponen' => 'jasa',
                        'nominal' => $porsiJasa,
                        'catatan' => 'Jasa pelayanan pinjaman',
                    ];
                }
                if ($porsiAdmin > 0) {
                    $komponenRows[] = [
                        'id_pembayaran_pinjaman' => $pembayaran->id_pembayaran_pinjaman,
                        'jenis_komponen' => 'administrasi',
                        'nominal' => $porsiAdmin,
                        'catatan' => 'Biaya administrasi periode pinjaman',
                    ];
                }
                if (!empty($komponenRows)) {
                    try {
                        DB::table('detail_pembayaran_pinjaman')->insert($komponenRows);
                    } catch (\Illuminate\Database\QueryException $e) {
                        \App\Services\NomorUnikService::syncSequence('detail_pembayaran_pinjaman', 'id_detail_pembayaran');
                        DB::table('detail_pembayaran_pinjaman')->insert($komponenRows);
                    }
                }

                // 4. Catat penerimaan kas di transaksi_keuangan tanpa menelan exception (BUG-006 & BUG-017)
                \App\Services\KeuanganService::recordPembayaranPinjaman($pembayaran, $pembayaran->dicatat_oleh);

                return $pembayaran;
            });

            return $this->success('Data pembayaran pinjaman berhasil ditambahkan dan sisa pinjaman berhasil diperbarui.', $item->fresh(), 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data pembayaran pinjaman.', $e);
        }
    }

    public function show(int $id_pembayaran_pinjaman): JsonResponse
    {
        try {
            $currentUser = auth('api')->user();
            $roleName = strtolower(trim($currentUser?->peran?->nama ?? ''));
            $isPengelola = in_array($roleName, ['admin', 'bendahara', 'ketua', 'pengawas'], true);

            $item = PembayaranPinjaman::query()
                ->with(['pinjaman.anggota'])
                ->find($id_pembayaran_pinjaman);

            if (!$item) {
                return $this->failure('Data pembayaran pinjaman tidak ditemukan.', null, 404);
            }

            if (!$isPengelola && $currentUser) {
                $idAnggota = $currentUser->anggota?->id_anggota;
                if ((int) ($item->pinjaman?->id_anggota) !== (int) $idAnggota) {
                    return $this->failure('Anda tidak memiliki akses untuk melihat rincian pembayaran ini.', null, 403);
                }
            }

            return $this->success('Data pembayaran pinjaman berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail pembayaran pinjaman.', $e);
        }
    }

    public function update(Request $request, int $id_pembayaran_pinjaman): JsonResponse
    {
        try {
            $user = auth('api')->user();
            $roleName = strtolower(trim($user?->peran?->nama ?? ''));
            if (!in_array($roleName, ['admin', 'ketua', 'bendahara'], true)) {
                return $this->failure('Hanya Admin, Ketua, atau Bendahara yang berhak memperbarui pembayaran pinjaman.', null, 403);
            }

            $item = PembayaranPinjaman::query()->find($id_pembayaran_pinjaman);
            if (!$item) {
                return $this->failure('Data pembayaran pinjaman tidak ditemukan.', null, 404);
            }

            $validated = $request->validate([
                'id_pinjaman' => ['sometimes', 'integer', 'exists:pinjaman,id_pinjaman'],
                'id_angsuran' => ['nullable', 'integer', 'exists:angsuran_pinjaman,id_angsuran'],
                'nominal' => ['sometimes', 'numeric', 'gt:0'],
                'tanggal_pembayaran' => ['sometimes', 'date'],
                'metode_pembayaran' => ['sometimes', 'string'],
                'nomor_kwitansi' => ['sometimes', 'string', Rule::unique('pembayaran_pinjaman', 'nomor_kwitansi')->ignore($id_pembayaran_pinjaman, 'id_pembayaran_pinjaman')],
                'status' => ['sometimes', 'string'],
                'id_transaksi_keuangan' => ['nullable', 'integer', 'exists:transaksi_keuangan,id_transaksi_keuangan', Rule::unique('pembayaran_pinjaman', 'id_transaksi_keuangan')->ignore($id_pembayaran_pinjaman, 'id_pembayaran_pinjaman')],
                'dicatat_oleh' => ['sometimes', 'integer', 'exists:users,id'],
                'diverifikasi_oleh' => ['nullable', 'integer', 'exists:users,id'],
                'diverifikasi_pada' => ['nullable', 'date'],
                'catatan' => ['nullable', 'string'],
            ]);

            // Jika transaksi kas sudah tercatat, tolak modifikasi nominal sepihak
            if ($item->id_transaksi_keuangan && isset($validated['nominal']) && (float) $validated['nominal'] !== (float) $item->nominal) {
                return $this->failure('Nominal tidak dapat diubah pada pembayaran pinjaman yang sudah dibukukan ke kas.', null, 422);
            }

            $item->fill($validated);
            $item->save();

            if (!$item->id_transaksi_keuangan) {
                \App\Services\KeuanganService::recordPembayaranPinjaman($item, $item->dicatat_oleh);
            }

            return $this->success('Data pembayaran pinjaman berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data pembayaran pinjaman.', $e);
        }
    }

    public function destroy(int $id_pembayaran_pinjaman): JsonResponse
    {
        try {
            $item = PembayaranPinjaman::query()->find($id_pembayaran_pinjaman);
            if (!$item) {
                return $this->failure('Data pembayaran pinjaman tidak ditemukan.', null, 404);
            }
            return $this->failure('Pembayaran pinjaman merupakan riwayat pelunasan piutang. Hard delete dinonaktifkan; koreksi harus melalui pembatalan dan jurnal pembalik.', ['id_pembayaran_pinjaman' => $id_pembayaran_pinjaman], 422);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data pembayaran pinjaman.', $e);
        }
    }
}
