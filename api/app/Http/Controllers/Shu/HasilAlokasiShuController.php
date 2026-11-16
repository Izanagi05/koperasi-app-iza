<?php

namespace App\Http\Controllers\Shu;

use App\Http\Controllers\Controller;
use App\Models\Keanggotaan\Anggota;
use App\Models\Shu\HasilAlokasiShu;
use App\Models\Shu\PeriodeShu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rule;
use Throwable;

class HasilAlokasiShuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        try {
            // 1. Jika dipanggil oleh shuApi.calculations(periodId): ?id_periode_shu=X
            if ($request->filled('id_periode_shu') && !$request->filled('id_hasil_alokasi')) {
                $idPeriode = (int) $request->query('id_periode_shu');
                $periode = PeriodeShu::with('hasilAlokasi.komponen')->find($idPeriode);
                if (!$periode) {
                    return $this->success('Data perhitungan SHU berhasil diambil.', []);
                }
                $hasCalculation = ((float) $periode->shu_setelah_pajak > 0) || $periode->hasilAlokasi->isNotEmpty();
                return $this->success(
                    'Data perhitungan SHU berhasil diambil.',
                    $hasCalculation ? [$periode->toCalculationArray()] : []
                );
            }

            // 2. Jika dipanggil oleh shuApi.allocations(calculationId): ?id_hasil_alokasi=X
            if ($request->filled('id_hasil_alokasi')) {
                $val = (int) $request->query('id_hasil_alokasi');
                $items = HasilAlokasiShu::query()
                    ->where('id_periode_shu', $val)
                    ->orderBy('id_komponen', 'asc')
                    ->get();
                return $this->success('Data hasil alokasi SHU berhasil diambil.', $items);
            }

            // 3. Jika dipanggil oleh shuApi.memberBases(year) (?tahun=YYYY) atau shuApi.latestMemberBases() (tanpa param)
            $tahun = $request->filled('tahun')
                ? (int) $request->query('tahun')
                : (int) (PeriodeShu::query()->max('tahun_buku') ?: date('Y'));

            $memberBases = $this->buildMemberBasesForYear($tahun);
            return $this->success('Data basis anggota untuk SHU berhasil diambil.', $memberBases);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil data hasil alokasi shu.', $e);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            // Deteksi jika ini adalah permintaan batch kalkulasi SHU dari frontend
            if ($request->has('members') || $request->has('schemeId') || (!$request->filled('id_komponen') && ($request->filled('periodId') || $request->filled('id_periode_shu')))) {
                $user = $request->user('api');
                $userId = $user ? $user->id : 1;
                $calcResult = \App\Services\KeuanganService::processBatchShu($request->all(), $userId);

                $periode = PeriodeShu::with('hasilAlokasi.komponen')->findOrFail($calcResult['id_periode_shu']);
                return $this->success('Kalkulasi SHU berhasil diproses.', $periode->toCalculationArray(), 201);
            }

            $uniqueValues = $request->all();
            $validated = $request->validate([
                'id_periode_shu' => ['required', 'integer', 'exists:periode_shu,id_periode_shu'],
                'id_komponen' => ['required', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('hasil_alokasi_shu', 'id_komponen')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))],
                'persentase_snapshot' => ['required', 'numeric'],
                'dasar_alokasi' => ['required', 'numeric'],
                'nominal_alokasi' => ['required', 'numeric'],
            ]);
            $item = HasilAlokasiShu::query()->create($validated);
            return $this->success('Data hasil alokasi shu berhasil ditambahkan.', $item, 201);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menambahkan data hasil alokasi shu.', $e);
        }
    }

    public function show(int $id_hasil_alokasi): JsonResponse
    {
        try {
            $item = HasilAlokasiShu::query()->find($id_hasil_alokasi);
            if (!$item) {
                $periode = PeriodeShu::with('hasilAlokasi.komponen')->find($id_hasil_alokasi);
                if ($periode) {
                    return $this->success('Data perhitungan SHU berhasil diambil.', $periode->toCalculationArray());
                }
                return $this->failure('Data hasil alokasi shu tidak ditemukan.', null, 404);
            }
            return $this->success('Data hasil alokasi shu berhasil diambil.', $item);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal mengambil detail hasil alokasi shu.', $e);
        }
    }

    public function update(Request $request, int $id_hasil_alokasi): JsonResponse
    {
        try {
            // Jika dipanggil oleh reviewCalculation / approveCalculation (di mana parameter adalah id_periode_shu)
            if (!$request->filled('id_komponen') && !$request->filled('nominal_alokasi')) {
                $periode = PeriodeShu::with('hasilAlokasi.komponen')->find($id_hasil_alokasi);
                if ($periode) {
                    $user = $request->user('api');
                    $action = strtolower((string) $request->input('action', ''));
                    $rawStatus = strtolower((string) $periode->getRawOriginal('status'));

                    if ($action === 'approve' || $rawStatus === 'diperiksa') {
                        $periode->status = 'disetujui';
                        $periode->disetujui_oleh = $user ? $user->id : 4;
                        $periode->disetujui_pada = now();
                    } else {
                        $periode->status = 'diperiksa';
                    }
                    $periode->save();

                    return $this->success('Status perhitungan SHU berhasil diperbarui.', $periode->fresh('hasilAlokasi.komponen')->toCalculationArray());
                }
            }

            $item = HasilAlokasiShu::query()->find($id_hasil_alokasi);
            if (!$item) {
                return $this->failure('Data hasil alokasi shu tidak ditemukan.', null, 404);
            }
            $uniqueValues = array_merge($item->getAttributes(), $request->all());
            $validated = $request->validate([
                'id_periode_shu' => ['sometimes', 'integer', 'exists:periode_shu,id_periode_shu'],
                'id_komponen' => ['sometimes', 'integer', 'exists:komponen_skema_shu,id_komponen', Rule::unique('hasil_alokasi_shu', 'id_komponen')->where(fn ($query) => $query->where('id_periode_shu', ($uniqueValues['id_periode_shu'] ?? null)))->ignore($id_hasil_alokasi, 'id_hasil_alokasi')],
                'persentase_snapshot' => ['sometimes', 'numeric'],
                'dasar_alokasi' => ['sometimes', 'numeric'],
                'nominal_alokasi' => ['sometimes', 'numeric'],
            ]);
            $item->fill($validated);
            $item->save();
            return $this->success('Data hasil alokasi shu berhasil diperbarui.', $item->fresh());
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal memperbarui data hasil alokasi shu.', $e);
        }
    }

    public function destroy(int $id_hasil_alokasi): JsonResponse
    {
        try {
            $periode = PeriodeShu::with('hasilAlokasi.komponen')->find($id_hasil_alokasi);
            if ($periode) {
                $sudahDibayar = DB::table('pembayaran_shu')
                    ->join('hasil_shu_penerima', 'pembayaran_shu.id_hasil_shu', '=', 'hasil_shu_penerima.id_hasil_shu')
                    ->where('hasil_shu_penerima.id_periode_shu', $periode->id_periode_shu)
                    ->exists();
                if ($sudahDibayar) {
                    return $this->failure('Perhitungan SHU tidak dapat dibatalkan karena sudah memiliki realisasi pembayaran.', null, 422);
                }
                $periode->status = 'dibatalkan';
                $periode->save();
                return $this->success('Perhitungan SHU berhasil dibatalkan.', $periode->toCalculationArray());
            }

            $item = HasilAlokasiShu::query()->find($id_hasil_alokasi);
            if (!$item) {
                return $this->failure('Data hasil alokasi shu tidak ditemukan.', null, 404);
            }
            $item->delete();
            return $this->success('Data hasil alokasi shu berhasil dihapus.', ['id_hasil_alokasi' => $id_hasil_alokasi]);
        } catch (ValidationException $e) {
            return $this->failure('Validasi gagal.', $e->errors(), 422);
        } catch (Throwable $e) {
            return $this->exceptionResponse('Gagal menghapus data hasil alokasi shu.', $e);
        }
    }

    private function buildMemberBasesForYear(int $tahun): array
    {
        $endDate = "{$tahun}-12-31";
        $startDate = "{$tahun}-01-01";

        $members = Anggota::query()
            ->where('status_keanggotaan', 'aktif')
            ->orderBy('id_anggota')
            ->get();

        return $members->map(function (Anggota $m) use ($startDate, $endDate) {
            $basicSavings = (float) DB::table('transaksi_simpanan as ts')
                ->join('simpanan as s', 'ts.id_simpanan', '=', 's.id_simpanan')
                ->join('jenis_simpanan as js', 's.id_jenis_simpanan', '=', 'js.id_jenis_simpanan')
                ->where('ts.id_anggota', $m->id_anggota)
                ->where('ts.status', 'diterima')
                ->whereRaw("UPPER(js.kode) = 'POKOK'")
                ->whereDate('ts.tanggal_pembayaran', '<=', $endDate)
                ->selectRaw("COALESCE(SUM(CASE WHEN ts.jenis_transaksi = 'setor' THEN ts.nominal ELSE -ts.nominal END), 0) as total")
                ->value('total');

            $mandatorySavings = (float) DB::table('transaksi_simpanan as ts')
                ->join('simpanan as s', 'ts.id_simpanan', '=', 's.id_simpanan')
                ->join('jenis_simpanan as js', 's.id_jenis_simpanan', '=', 'js.id_jenis_simpanan')
                ->where('ts.id_anggota', $m->id_anggota)
                ->where('ts.status', 'diterima')
                ->whereRaw("UPPER(js.kode) = 'WAJIB'")
                ->whereDate('ts.tanggal_pembayaran', '<=', $endDate)
                ->selectRaw("COALESCE(SUM(CASE WHEN ts.jenis_transaksi = 'setor' THEN ts.nominal ELSE -ts.nominal END), 0) as total")
                ->value('total');

            $remainingDebt = (float) DB::table('pinjaman')
                ->where('id_anggota', $m->id_anggota)
                ->whereIn('status', ['aktif', 'macet'])
                ->sum('sisa_pinjaman');

            $loanService = (float) DB::table('detail_pembayaran_pinjaman as dpp')
                ->join('pembayaran_pinjaman as pp', 'dpp.id_pembayaran_pinjaman', '=', 'pp.id_pembayaran_pinjaman')
                ->join('pinjaman as p', 'pp.id_pinjaman', '=', 'p.id_pinjaman')
                ->where('p.id_anggota', $m->id_anggota)
                ->whereIn('dpp.jenis_komponen', ['jasa', 'administrasi'])
                ->whereBetween('pp.tanggal_pembayaran', [$startDate, $endDate])
                ->sum('dpp.nominal');

            $purchases = (float) DB::table('penjualan_barang')
                ->where('id_anggota', $m->id_anggota)
                ->whereIn('status', ['selesai', 'completed', 'POSTED'])
                ->whereBetween('tanggal_penjualan', [$startDate, $endDate])
                ->sum('total_penjualan');

            return [
                'memberId' => (string) $m->id_anggota,
                'name' => $m->nama_lengkap,
                'basicSavings' => max(0.0, $basicSavings),
                'mandatorySavings' => max(0.0, $mandatorySavings),
                'remainingDebt' => max(0.0, $remainingDebt),
                'loanService' => max(0.0, $loanService),
                'purchases' => max(0.0, $purchases),
                'training' => 0.0,
            ];
        })->values()->all();
    }


}
