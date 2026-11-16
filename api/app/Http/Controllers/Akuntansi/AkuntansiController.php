<?php

namespace App\Http\Controllers\Akuntansi;

use App\Http\Controllers\Controller;
use App\Models\Akuntansi\AkunAkuntansi;
use App\Models\Akuntansi\DetailJurnalUmum;
use App\Models\Akuntansi\JurnalUmum;
use App\Models\Akuntansi\PeriodeAkuntansi;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AkuntansiController extends Controller
{
    protected const ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];
    protected const PERIOD_STATUSES = ['DRAFT', 'OPEN', 'CLOSED', 'LOCKED'];
    protected const JOURNAL_TYPES = ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'OPENING_BALANCE', 'CLOSING', 'CORRECTION'];

    public function periods(): JsonResponse
    {
        $items = PeriodeAkuntansi::query()
            ->orderByDesc('tanggal_mulai')
            ->orderByDesc('id')
            ->get()
            ->map(fn (PeriodeAkuntansi $item) => $this->mapPeriod($item));

        return response()->json(['data' => $items]);
    }

    public function storePeriod(Request $request): JsonResponse
    {
        $name = $request->input('name') ?? $request->input('nama');
        $startDate = $request->input('startDate') ?? $request->input('tanggal_mulai');
        $endDate = $request->input('endDate') ?? $request->input('tanggal_selesai');

        $request->merge([
            'nama' => $name,
            'tanggal_mulai' => $startDate,
            'tanggal_selesai' => $endDate,
        ]);

        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after_or_equal:tanggal_mulai'],
        ]);

        $period = DB::transaction(function () use ($data) {
            $overlap = PeriodeAkuntansi::query()
                ->whereDate('tanggal_mulai', '<=', $data['tanggal_selesai'])
                ->whereDate('tanggal_selesai', '>=', $data['tanggal_mulai'])
                ->lockForUpdate()
                ->exists();

            if ($overlap) {
                throw ValidationException::withMessages([
                    'startDate' => 'Rentang periode bertumpang tindih dengan periode yang sudah ada.',
                    'tanggal_mulai' => 'Rentang periode bertumpang tindih dengan periode yang sudah ada.',
                ]);
            }

            return PeriodeAkuntansi::create([
                'nama' => $data['nama'],
                'tanggal_mulai' => $data['tanggal_mulai'],
                'tanggal_selesai' => $data['tanggal_selesai'],
                'status' => 'OPEN',
            ]);
        });

        return response()->json(['data' => $this->mapPeriod($period)], 201);
    }

    public function updatePeriod(Request $request, int $id): JsonResponse
    {
        $period = PeriodeAkuntansi::query()->findOrFail($id);
        if ($period->status !== 'OPEN' && $period->status !== 'DRAFT') {
            throw ValidationException::withMessages(['status' => 'Periode yang sudah ditutup atau dikunci tidak dapat diubah.']);
        }

        $name = $request->input('name') ?? $request->input('nama');
        $startDate = $request->input('startDate') ?? $request->input('tanggal_mulai');
        $endDate = $request->input('endDate') ?? $request->input('tanggal_selesai');

        $start = $startDate ?? $period->tanggal_mulai->format('Y-m-d');
        $end = $endDate ?? $period->tanggal_selesai->format('Y-m-d');

        if (strtotime($end) < strtotime($start)) {
            throw ValidationException::withMessages([
                'endDate' => 'Tanggal akhir harus sama dengan atau setelah tanggal mulai.',
                'tanggal_selesai' => 'Tanggal akhir harus sama dengan atau setelah tanggal mulai.',
            ]);
        }

        $overlap = PeriodeAkuntansi::query()
            ->where('id', '<>', $period->getKey())
            ->whereDate('tanggal_mulai', '<=', $end)
            ->whereDate('tanggal_selesai', '>=', $start)
            ->exists();
        if ($overlap) {
            throw ValidationException::withMessages([
                'startDate' => 'Rentang periode bertumpang tindih dengan periode yang sudah ada.',
                'tanggal_mulai' => 'Rentang periode bertumpang tindih dengan periode yang sudah ada.',
            ]);
        }

        $hasOutOfRangeJournal = $period->jurnal()
            ->where(fn (Builder $builder) => $builder->whereDate('tanggal', '<', $start)->orWhereDate('tanggal', '>', $end))
            ->exists();
        if ($hasOutOfRangeJournal) {
            throw ValidationException::withMessages([
                'startDate' => 'Rentang periode tidak dapat diubah karena terdapat jurnal di luar rentang baru.',
                'tanggal_mulai' => 'Rentang periode tidak dapat diubah karena terdapat jurnal di luar rentang baru.',
            ]);
        }

        $period->fill([
            'nama' => $name ?? $period->nama,
            'tanggal_mulai' => $start,
            'tanggal_selesai' => $end,
        ])->save();

        return response()->json(['data' => $this->mapPeriod($period->fresh())]);
    }

    public function closePeriod(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['lock' => ['sometimes', 'boolean']]);

        $period = DB::transaction(function () use ($id, $data, $request) {
            $period = PeriodeAkuntansi::query()->lockForUpdate()->findOrFail($id);
            if (!in_array($period->status, ['OPEN', 'DRAFT'], true)) {
                throw ValidationException::withMessages(['status' => 'Periode sudah ditutup atau dikunci.']);
            }

            $hasDraft = $period->jurnal()->where('status', 'DRAFT')->exists();
            if ($hasDraft) {
                throw ValidationException::withMessages(['status' => 'Masih terdapat jurnal draft. Posting atau batalkan jurnal draft sebelum menutup periode.']);
            }

            // Buat jurnal penutup (CLOSING) otomatis jika belum ada pada periode ini
            $actorId = $request->user('api')?->getAuthIdentifier() ?? 1;
            $this->ensureClosingJournal($period, (int) $actorId);

            $period->status = !empty($data['lock']) ? 'LOCKED' : 'CLOSED';
            $period->ditutup_oleh = $actorId;
            $period->ditutup_pada = now();
            $period->save();

            return $period;
        });

        return response()->json(['data' => $this->mapPeriod($period)]);
    }

    public function reopenPeriod(Request $request, int $id): JsonResponse
    {
        $period = DB::transaction(function () use ($id) {
            $period = PeriodeAkuntansi::query()->lockForUpdate()->findOrFail($id);
            if ($period->status !== 'CLOSED') {
                throw ValidationException::withMessages(['status' => 'Hanya periode berstatus CLOSED yang dapat dibuka kembali. Periode LOCKED memerlukan prosedur pembukaan khusus.']);
            }

            $period->status = 'OPEN';
            $period->ditutup_oleh = null;
            $period->ditutup_pada = null;
            $period->save();

            return $period;
        });

        return response()->json(['data' => $this->mapPeriod($period)]);
    }

    public function saveOpeningBalances(Request $request, int $periodId): JsonResponse
    {
        $balancesInput = $request->input('balances') ?? $request->input('saldo_awal');
        if (is_array($balancesInput)) {
            $normalized = [];
            foreach ($balancesInput as $item) {
                $normalized[] = [
                    'accountId' => $item['accountId'] ?? $item['kode_akun'] ?? $item['id_akun'] ?? null,
                    'debit' => $item['debit'] ?? 0,
                    'credit' => $item['credit'] ?? $item['kredit'] ?? 0,
                ];
            }
            $request->merge(['balances' => $normalized]);
        }

        $data = $request->validate([
            'balances' => ['required', 'array', 'min:2'],
            'balances.*.accountId' => ['required', 'string', 'distinct', 'exists:akun_akuntansi,kode'],
            'balances.*.debit' => ['required', 'numeric', 'min:0'],
            'balances.*.credit' => ['required', 'numeric', 'min:0'],
        ]);

        $journal = DB::transaction(function () use ($periodId, $data, $request) {
            $period = PeriodeAkuntansi::query()->lockForUpdate()->findOrFail($periodId);
            if ($period->status !== 'OPEN') {
                throw ValidationException::withMessages(['periodId' => 'Saldo awal hanya dapat dicatat pada periode OPEN.']);
            }
            $hasEarlierPostedJournal = JurnalUmum::query()
                ->whereNotNull('diposting_pada')
                ->whereDate('tanggal', '<', $period->tanggal_mulai->format('Y-m-d'))
                ->exists();
            if ($hasEarlierPostedJournal) {
                throw ValidationException::withMessages(['balances' => 'Saldo awal hanya dapat dimasukkan pada awal pembukuan koperasi. Neraca berikutnya bersifat kumulatif dan membawa saldo tahun sebelumnya.']);
            }
            if ($period->jurnal()->where('jenis', 'OPENING_BALANCE')->whereNotNull('diposting_pada')->exists()) {
                throw ValidationException::withMessages(['balances' => 'Saldo awal untuk periode ini sudah dibukukan.']);
            }

            $lines = collect($data['balances'])->map(fn ($line) => [
                'accountingAccountId' => $line['accountId'],
                'debit' => $line['debit'],
                'credit' => $line['credit'],
            ])->all();
            $this->assertBalancedPayload($lines);

            $journal = JurnalUmum::create([
                'nomor' => $this->newJournalNumber(),
                'id_periode_akuntansi' => $period->id,
                'tanggal' => $period->tanggal_mulai,
                'jenis' => 'OPENING_BALANCE',
                'keterangan' => 'Pencatatan saldo awal periode ' . $period->nama,
                'status' => 'DRAFT',
                'dibuat_oleh' => $request->user('api')->getAuthIdentifier(),
            ]);
            $this->replaceLines($journal, $lines);
            $this->postJournalRecord($journal, $request->user('api')->getAuthIdentifier());

            return $journal->fresh(['periode', 'detail.akun']);
        });

        return response()->json(['data' => $this->mapJournal($journal)], 201);
    }

    public function accounts(Request $request): JsonResponse
    {
        $query = AkunAkuntansi::query()->with('induk');
        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $query->where(fn (Builder $builder) => $builder
                ->where('kode', 'ILIKE', "%{$search}%")
                ->orWhere('nama', 'ILIKE', "%{$search}%")
                ->orWhere('kelompok_akun', 'ILIKE', "%{$search}%"));
        }
        if ($request->filled('type')) {
            $query->where('jenis', $request->query('type'));
        } elseif ($request->filled('jenis')) {
            $query->where('jenis', $request->query('jenis'));
        }
        if ($request->has('activeOnly')) {
            $activeOnly = filter_var($request->query('activeOnly'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($activeOnly !== null) {
                $query->where('aktif', $activeOnly);
            }
        } elseif ($request->has('aktif')) {
            $aktif = filter_var($request->query('aktif'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($aktif !== null) {
                $query->where('aktif', $aktif);
            }
        }

        $items = $query->orderBy('kode')->get()->map(fn (AkunAkuntansi $account) => $this->mapAccount($account));
        return response()->json(['data' => $items]);
    }

    public function storeAccount(Request $request): JsonResponse
    {
        $data = $this->validateAccount($request);
        $account = AkunAkuntansi::create($this->accountAttributes($data));
        return response()->json(['data' => $this->mapAccount($account->fresh('induk'))], 201);
    }

    public function updateAccount(Request $request, string $id): JsonResponse
    {
        $account = AkunAkuntansi::query()->where('kode', $id)->firstOrFail();
        $data = $this->validateAccount($request, (int) $account->id);
        $data['id'] = $account->kode;
        if ($data['code'] !== $account->kode && $account->detailJurnal()->exists()) {
            throw ValidationException::withMessages(['code' => 'Kode akun tidak dapat diubah karena sudah digunakan dalam jurnal.']);
        }
        $account->fill($this->accountAttributes($data))->save();
        return response()->json(['data' => $this->mapAccount($account->fresh('induk'))]);
    }

    public function journals(Request $request): JsonResponse
    {
        $query = JurnalUmum::query()->with(['periode', 'detail.akun']);
        $from = $request->query('from') ?? $request->query('dari');
        $to = $request->query('to') ?? $request->query('sampai');
        $periodId = $request->query('periodId') ?? $request->query('id_periode_akuntansi');

        if ($from) $query->whereDate('tanggal', '>=', $from);
        if ($to) $query->whereDate('tanggal', '<=', $to);
        if ($request->filled('status')) $query->where('status', $request->query('status'));
        if ($periodId) $query->where('id_periode_akuntansi', $periodId);

        $items = $query->orderByDesc('tanggal')->orderByDesc('id')->limit(500)
            ->get()->map(fn (JurnalUmum $journal) => $this->mapJournal($journal));
        return response()->json(['data' => $items]);
    }

    public function showJournal(int $id): JsonResponse
    {
        $journal = JurnalUmum::query()->with(['periode', 'detail.akun'])->findOrFail($id);
        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function storeJournal(Request $request): JsonResponse
    {
        $data = $this->validateJournal($request);
        $journal = DB::transaction(function () use ($data, $request) {
            $period = PeriodeAkuntansi::query()->lockForUpdate()->findOrFail($data['accountingPeriodId']);
            if ($period->status !== 'OPEN') {
                throw ValidationException::withMessages(['accountingPeriodId' => 'Jurnal hanya dapat dibuat pada periode OPEN.']);
            }
            $this->assertDateInsidePeriod($data['date'], $period);

            $journal = JurnalUmum::create([
                'nomor' => $this->newJournalNumber(),
                'id_periode_akuntansi' => $period->id,
                'tanggal' => $data['date'],
                'jenis' => $data['type'],
                'keterangan' => $data['description'],
                'id_transaksi_keuangan' => $data['financeTransactionId'] ?? null,
                'status' => 'DRAFT',
                'dibuat_oleh' => $request->user('api')->getAuthIdentifier(),
            ]);
            $this->replaceLines($journal, $data['lines']);
            return $journal->fresh(['periode', 'detail.akun']);
        });

        return response()->json(['data' => $this->mapJournal($journal)], 201);
    }

    public function updateJournal(Request $request, int $id): JsonResponse
    {
        $data = $this->validateJournal($request, true);
        $journal = DB::transaction(function () use ($id, $data) {
            $journal = JurnalUmum::query()->lockForUpdate()->findOrFail($id);
            if ($journal->status !== 'DRAFT') {
                throw ValidationException::withMessages(['status' => 'Hanya jurnal DRAFT yang dapat diubah. Jurnal yang sudah dibukukan harus dikoreksi melalui jurnal pembalik.']);
            }

            $period = PeriodeAkuntansi::query()->lockForUpdate()->findOrFail($journal->id_periode_akuntansi);
            if ($period->status !== 'OPEN') {
                throw ValidationException::withMessages(['accountingPeriodId' => 'Periode jurnal tidak lagi terbuka.']);
            }
            $date = $data['date'] ?? $journal->tanggal->format('Y-m-d');
            $this->assertDateInsidePeriod($date, $period);

            $journal->fill([
                'tanggal' => $date,
                'jenis' => $data['type'] ?? $journal->jenis,
                'keterangan' => $data['description'] ?? $journal->keterangan,
            ])->save();
            if (array_key_exists('lines', $data)) {
                $this->replaceLines($journal, $data['lines']);
            }
            return $journal->fresh(['periode', 'detail.akun']);
        });

        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function postJournal(Request $request, int $id): JsonResponse
    {
        $journal = DB::transaction(function () use ($id, $request) {
            $journal = JurnalUmum::query()->lockForUpdate()->findOrFail($id);
            $this->postJournalRecord($journal, $request->user('api')->getAuthIdentifier());
            return $journal->fresh(['periode', 'detail.akun']);
        });

        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function cancelJournal(Request $request, int $id): JsonResponse
    {
        $reason = $request->input('reason') ?? $request->input('alasan');
        $request->merge(['reason' => $reason]);
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:2000']]);

        $journal = DB::transaction(function () use ($id, $data, $request) {
            $actorId = $request->user('api')->getAuthIdentifier();
            $journal = JurnalUmum::query()->with('detail')->lockForUpdate()->findOrFail($id);
            if ($journal->status === 'CANCELLED') {
                throw ValidationException::withMessages(['status' => 'Jurnal sudah dibatalkan.']);
            }

            if ($journal->status === 'DRAFT') {
                $journal->status = 'CANCELLED';
                $journal->dibatalkan_pada = now();
                $journal->dibatalkan_oleh = $actorId;
                $journal->id_transaksi_keuangan = null;
                $journal->alasan_pembatalan = $data['reason'];
                $journal->save();
                return $journal->fresh(['periode', 'detail.akun']);
            }

            if (!$journal->diposting_pada) {
                throw ValidationException::withMessages(['status' => 'Jurnal tidak memiliki waktu pembukuan yang valid.']);
            }

            $today = now()->toDateString();
            $period = PeriodeAkuntansi::query()
                ->where('status', 'OPEN')
                ->whereDate('tanggal_mulai', '<=', $today)
                ->whereDate('tanggal_selesai', '>=', $today)
                ->lockForUpdate()
                ->first();
            if (!$period) {
                throw ValidationException::withMessages(['period' => 'Tidak ada periode OPEN yang mencakup tanggal hari ini untuk mencatat jurnal pembalik.']);
            }

            $reversal = JurnalUmum::create([
                'nomor' => $this->newJournalNumber(),
                'id_periode_akuntansi' => $period->id,
                'tanggal' => $today,
                'jenis' => 'CORRECTION',
                'keterangan' => 'Jurnal pembalik dari ' . $journal->nomor . ': ' . $data['reason'],
                'id_transaksi_keuangan' => null,
                'status' => 'POSTED',
                'dibuat_oleh' => $actorId,
                'diposting_oleh' => $actorId,
                'diposting_pada' => now(),
                'id_pembalik_dari' => $journal->id,
            ]);

            foreach ($journal->detail as $line) {
                $reversal->detail()->create([
                    'id_akun_akuntansi' => $line->id_akun_akuntansi,
                    'keterangan' => 'Pembalik: ' . ($line->keterangan ?: $journal->keterangan),
                    'debit' => $line->kredit,
                    'kredit' => $line->debit,
                    'id_anggota' => $line->id_anggota,
                    'id_pinjaman' => $line->id_pinjaman,
                    'id_barang' => $line->id_barang,
                    'id_aset' => $line->id_aset,
                ]);
            }

            $journal->status = 'CANCELLED';
            $journal->dibatalkan_pada = now();
            $journal->dibatalkan_oleh = $actorId;
            $journal->alasan_pembatalan = $data['reason'];
            $journal->save();

            return $journal->fresh(['periode', 'detail.akun']);
        });

        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function trialBalance(Request $request): JsonResponse
    {
        $date = $request->query('date') ?? $request->query('tanggal');
        $request->merge(['date' => $date]);
        $data = $request->validate(['date' => ['required', 'date']]);
        $totals = $this->accountTotals($data['date']);

        $rows = AkunAkuntansi::query()->orderBy('kode')->get()->map(function (AkunAkuntansi $account) use ($totals) {
            $amounts = $totals->get($account->id, ['debit' => 0, 'credit' => 0]);
            $net = (int) round(($amounts['debit'] - $amounts['credit']) * 100);
            return [
                'accountingAccountId' => $account->kode,
                'accountCode' => $account->kode,
                'accountName' => $account->nama,
                'kodeAkun' => $account->kode,
                'namaAkun' => $account->nama,
                'debit' => max($net, 0) / 100,
                'credit' => max(-$net, 0) / 100,
                'kredit' => max(-$net, 0) / 100,
                'balance' => $this->normalBalanceAmount($account, $amounts),
                'saldo' => $this->normalBalanceAmount($account, $amounts),
            ];
        });

        return response()->json(['data' => [
            'asOfDate' => $data['date'],
            'tanggal' => $data['date'],
            'rows' => $rows,
            'totalDebit' => $rows->sum('debit'),
            'totalCredit' => $rows->sum('credit'),
            'totalKredit' => $rows->sum('credit'),
        ]]);
    }

    public function profitAndLoss(Request $request): JsonResponse
    {
        $yearInput = $request->query('year') ?? $request->query('tahun');
        $request->merge(['year' => $yearInput]);
        $data = $request->validate(['year' => ['required', 'integer', 'min:1900', 'max:2200']]);
        $year = (int) $data['year'];
        $start = sprintf('%04d-01-01', $year);
        $end = sprintf('%04d-12-31', $year);
        $current = $this->periodAccountTotals($start, $end, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $previous = $this->periodAccountTotals(sprintf('%04d-01-01', $year - 1), sprintf('%04d-12-31', $year - 1), ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $opening = $this->openingAccountTotals($start, $end);
        $ending = $this->accountTotals($end);
        $accounts = AkunAkuntansi::query()->whereIn('jenis', ['REVENUE', 'EXPENSE'])->orderBy('kode')->get();
        $byCode = $accounts->keyBy('kode');

        $balanceByCode = function (string $code, $totals) use ($byCode): float {
            $account = $byCode->get($code);
            if (!$account) return 0.0;
            return $this->normalBalanceAmount($account, $totals->get($account->id, ['debit' => 0, 'credit' => 0]));
        };

        $penjualan = max(0, $balanceByCode('4101', $current));
        $hpp = max(0, $balanceByCode('5101', $current));
        $persediaanAwal = max(0, $this->balanceByCodeFromAnyType('1301', $opening));
        $persediaanAkhir = max(0, $this->balanceByCodeFromAnyType('1301', $ending));
        $pembelian = max(0, round($persediaanAkhir - $persediaanAwal + $hpp, 2));
        $jasaPinjaman = max(0, $balanceByCode('4201', $current));
        $pendapatanLain = 0.0;
        $partisipasi = 0.0;
        $bebanUsaha = [];
        $jumlahBeban = 0.0;
        $pajak = max(0, $balanceByCode('7101', $current));

        foreach ($accounts as $account) {
            $amounts = $current->get($account->id, ['debit' => 0, 'credit' => 0]);
            $value = max(0, $this->normalBalanceAmount($account, $amounts));
            if ($account->jenis === 'REVENUE') {
                if (Str::contains(Str::lower($account->kelompok_akun . ' ' . $account->nama), 'partisipasi')) {
                    $partisipasi += $value;
                } elseif (!in_array($account->kode, ['4101', '4201'], true)) {
                    $pendapatanLain += $value;
                }
                continue;
            }

            if (in_array($account->kode, ['5101', '7101'], true)) continue;
            if ($value === 0.0) continue;
            $bebanUsaha[] = [
                'akun' => $account->nama,
                'currentYear' => $value,
                'previousYear' => max(0, $this->normalBalanceAmount($account, $previous->get($account->id, ['debit' => 0, 'credit' => 0]))),
            ];
            $jumlahBeban += $value;
        }

        $hasilPerdagangan = $penjualan - $hpp;
        $shuSebelumPajak = $hasilPerdagangan + $jasaPinjaman + $partisipasi + $pendapatanLain - $jumlahBeban;

        return response()->json(['data' => [
            'koperasi' => (string) config('app.name', 'Koperasi'),
            'startDate' => $start,
            'endDate' => $end,
            'tanggalMulai' => $start,
            'tanggalSelesai' => $end,
            'penjualan' => $penjualan,
            'persediaanAwal' => $persediaanAwal,
            'pembelian' => $pembelian,
            'barangSiapDijual' => $persediaanAwal + $pembelian,
            'persediaanAkhir' => $persediaanAkhir,
            'hargaPokokPembelian' => $hpp,
            'pendapatanPenjualanBruto' => $hasilPerdagangan,
            'pendapatanJasaSimpanPinjam' => $jasaPinjaman,
            'partisipasiNetoAnggota' => $partisipasi,
            'bebanUsaha' => $bebanUsaha,
            'jumlahBebanUsaha' => $jumlahBeban,
            'pendapatanLain' => $pendapatanLain,
            'shuSebelumPajak' => $shuSebelumPajak,
            'pajakPenghasilan' => $pajak,
            'shuSetelahPajak' => $shuSebelumPajak - $pajak,
        ]]);
    }

    public function balanceSheet(Request $request): JsonResponse
    {
        $dateInput = $request->query('date') ?? $request->query('tanggal');
        $request->merge(['date' => $dateInput]);
        $data = $request->validate(['date' => ['required', 'date']]);
        $date = $data['date'];
        $previousDate = ((int) substr($date, 0, 4) - 1) . '-12-31';
        $currentTotals = $this->accountTotals($date);
        $previousTotals = $this->accountTotals($previousDate);
        $currentYearStart = date('Y-01-01', strtotime($date));
        $previousYearStart = date('Y-01-01', strtotime($previousDate));
        $currentPL = $this->periodAccountTotals($currentYearStart, $date, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $previousPL = $this->periodAccountTotals($previousYearStart, $previousDate, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);

        $accounts = AkunAkuntansi::query()
            ->whereIn('jenis', ['ASSET', 'LIABILITY', 'EQUITY'])
            ->where('posisi_laporan', 'BALANCE_SHEET')
            ->orderBy('kode')->get();
        $currentRows = [];
        $previousRows = [];
        $assetRows = [];
        $liabilityRows = [];
        $equityRows = [];
        $totalAssets = 0.0;
        $totalLiabilities = 0.0;
        $totalEquity = 0.0;
        $previousAssets = 0.0;
        $previousLiabilities = 0.0;
        $previousEquity = 0.0;

        foreach ($accounts as $account) {
            $current = $this->normalBalanceAmount($account, $currentTotals->get($account->id, ['debit' => 0, 'credit' => 0]));
            $previous = $this->normalBalanceAmount($account, $previousTotals->get($account->id, ['debit' => 0, 'credit' => 0]));
            if ($account->jenis === 'ASSET' && $account->saldo_normal === 'CREDIT') {
                $current *= -1;
                $previous *= -1;
            }
            $currentRows[] = ['akun' => $account->nama, 'currentYear' => $current, 'previousYear' => $previous];
            $previousRows[] = ['akun' => $account->nama, 'currentYear' => $previous, 'previousYear' => $previous];
            $row = [
                'code' => $account->kode,
                'name' => $account->nama,
                'kode' => $account->kode,
                'nama' => $account->nama,
                'current' => $current,
                'previous' => $previous,
            ];

            if ($account->jenis === 'ASSET') {
                $assetRows[] = $row;
                $totalAssets += $current;
                $previousAssets += $previous;
            } elseif ($account->jenis === 'LIABILITY') {
                $liabilityRows[] = $row;
                $totalLiabilities += $current;
                $previousLiabilities += $previous;
            } elseif ($account->jenis === 'EQUITY') {
                $equityRows[] = $row;
                $totalEquity += $current;
                $previousEquity += $previous;
            }
        }

        $hasCurrentClosing = JurnalUmum::query()
            ->where('jenis', 'CLOSING')->whereNotNull('diposting_pada')
            ->whereDate('tanggal', '>=', $currentYearStart)->whereDate('tanggal', '<=', $date)->exists();
        $hasPreviousClosing = JurnalUmum::query()
            ->where('jenis', 'CLOSING')->whereNotNull('diposting_pada')
            ->whereDate('tanggal', '>=', $previousYearStart)->whereDate('tanggal', '<=', $previousDate)->exists();
        $currentNetIncome = $hasCurrentClosing ? 0.0 : $this->periodNetIncome($currentPL);
        $previousNetIncome = $hasPreviousClosing ? 0.0 : $this->periodNetIncome($previousPL);
        if (!$hasCurrentClosing) {
            $currentRows[] = ['akun' => 'SHU Tahun Berjalan', 'currentYear' => $currentNetIncome, 'previousYear' => $previousNetIncome];
            $equityRows[] = ['code' => '3999', 'name' => 'SHU Tahun Berjalan', 'kode' => '3999', 'nama' => 'SHU Tahun Berjalan', 'current' => $currentNetIncome, 'previous' => $previousNetIncome];
            $totalEquity += $currentNetIncome;
        }
        if (!$hasPreviousClosing) {
            $previousRows[] = ['akun' => 'SHU Tahun Berjalan', 'currentYear' => $previousNetIncome, 'previousYear' => $previousNetIncome];
            $previousEquity += $previousNetIncome;
        }

        $totalLiabilitiesAndEquity = $totalLiabilities + $totalEquity;
        return response()->json(['data' => [
            'koperasi' => (string) config('app.name', 'Koperasi'),
            'asOfDate' => $date,
            'tanggal' => $date,
            'currentYear' => $currentRows,
            'previousYear' => $previousRows,
            'assets' => ['title' => 'Aktiva', 'rows' => $assetRows, 'total' => $totalAssets, 'previousTotal' => $previousAssets],
            'liabilities' => ['title' => 'Kewajiban', 'rows' => $liabilityRows, 'total' => $totalLiabilities, 'previousTotal' => $previousLiabilities],
            'equity' => ['title' => 'Modal & Ekuitas', 'rows' => $equityRows, 'total' => $totalEquity, 'previousTotal' => $previousEquity],
            'totalAssets' => $totalAssets,
            'totalLiabilities' => $totalLiabilities,
            'totalEquity' => $totalEquity,
            'totalLiabilitiesAndEquity' => $totalLiabilitiesAndEquity,
            'isBalanced' => abs($totalAssets - $totalLiabilitiesAndEquity) < 0.5,
            'difference' => round($totalAssets - $totalLiabilitiesAndEquity, 2),
        ]]);
    }

    public function accountLedger(Request $request, string $accountId): JsonResponse
    {
        $account = AkunAkuntansi::query()->where('kode', $accountId)->firstOrFail();
        $accId = (int) $account->id;
        $from = $request->query('from') ?? $request->query('dari') ?? '1900-01-01';
        $to = $request->query('to') ?? $request->query('sampai') ?? now()->toDateString();

        $openingRows = $this->accountLineQuery($accId)
            ->whereDate('j.tanggal', '<', $from)
            ->selectRaw('COALESCE(SUM(l.debit), 0) as debit, COALESCE(SUM(l.kredit), 0) as credit')
            ->first();
        $openingBalance = $this->normalBalanceAmount($account, [
            'debit' => $openingRows->debit ?? 0,
            'credit' => $openingRows->credit ?? 0,
        ]);

        $lines = $this->accountLineQuery($accId)
            ->whereDate('j.tanggal', '>=', $from)
            ->whereDate('j.tanggal', '<=', $to)
            ->orderBy('j.tanggal')->orderBy('j.nomor')->orderBy('l.id')
            ->get();

        $balance = $openingBalance;
        $movements = $lines->map(function ($line) use (&$balance, $account) {
            $debit = (float) $line->debit;
            $credit = (float) $line->kredit;
            $balance += $account->saldo_normal === 'DEBIT' ? $debit - $credit : $credit - $debit;
            return [
                'date' => $line->tanggal,
                'tanggal' => $line->tanggal,
                'journalNumber' => $line->nomor,
                'nomorJurnal' => $line->nomor,
                'description' => $line->line_description ?: $line->journal_description,
                'keterangan' => $line->line_description ?: $line->journal_description,
                'debit' => $debit,
                'credit' => $credit,
                'kredit' => $credit,
                'balance' => round($balance, 2),
                'saldo' => round($balance, 2),
            ];
        });

        return response()->json(['data' => [
            'account' => $this->mapAccount($account),
            'akun' => $this->mapAccount($account),
            'openingBalance' => round($openingBalance, 2),
            'saldoAwal' => round($openingBalance, 2),
            'movements' => $movements,
        ]]);
    }

    protected function validateAccount(Request $request, ?int $id = null): array
    {
        $code = $request->input('code') ?? $request->input('kode');
        $name = $request->input('name') ?? $request->input('nama');
        $type = $request->input('type') ?? $request->input('jenis');
        $group = $request->input('group') ?? $request->input('kelompok_akun');
        $parent = $request->input('parentAccountId') ?? $request->input('id_induk_akun');
        $reportPos = $request->input('reportPosition') ?? $request->input('posisi_laporan');
        $normalBal = $request->input('normalBalance') ?? $request->input('saldo_normal');
        $isActive = $request->has('isActive') ? $request->boolean('isActive') : ($request->has('aktif') ? $request->boolean('aktif') : true);

        $request->merge([
            'code' => $code,
            'name' => $name,
            'type' => $type,
            'group' => $group,
            'parentAccountId' => $parent,
            'reportPosition' => $reportPos,
            'normalBalance' => $normalBal,
            'isActive' => $isActive,
        ]);

        $uniqueCode = Rule::unique('akun_akuntansi', 'kode');
        if ($id) $uniqueCode = $uniqueCode->ignore($id);

        return $request->validate([
            'code' => ['required', 'string', 'max:40', $uniqueCode],
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(self::ACCOUNT_TYPES)],
            'group' => ['required', 'string', 'max:100'],
            'parentAccountId' => ['nullable', 'string', 'exists:akun_akuntansi,kode'],
            'reportPosition' => ['required', Rule::in(['BALANCE_SHEET', 'PHU', 'RELATED'])],
            'normalBalance' => ['required', Rule::in(['DEBIT', 'CREDIT'])],
            'isActive' => ['required', 'boolean'],
        ]);
    }

    protected function accountAttributes(array $data): array
    {
        if (!empty($data['parentAccountId']) && isset($data['id'])) {
            $parentId = AkunAkuntansi::query()->where('kode', $data['parentAccountId'])->value('id');
            if ((int) $parentId === (int) AkunAkuntansi::query()->where('kode', $data['id'])->value('id')) {
                throw ValidationException::withMessages(['parentAccountId' => 'Akun tidak dapat menjadi induk bagi dirinya sendiri.']);
            }
        }

        return [
            'kode' => $data['code'],
            'nama' => $data['name'],
            'jenis' => $data['type'],
            'kelompok_akun' => $data['group'],
            'id_induk_akun' => !empty($data['parentAccountId'])
                ? AkunAkuntansi::query()->where('kode', $data['parentAccountId'])->value('id')
                : null,
            'posisi_laporan' => $data['reportPosition'],
            'saldo_normal' => $data['normalBalance'],
            'aktif' => $data['isActive'],
        ];
    }

    protected function validateJournal(Request $request, bool $partial = false): array
    {
        $date = $request->input('date') ?? $request->input('tanggal');
        $type = $request->input('type') ?? $request->input('jenis');
        $description = $request->input('description') ?? $request->input('keterangan');
        $periodId = $request->input('accountingPeriodId') ?? $request->input('id_periode_akuntansi');
        $finId = $request->input('financeTransactionId') ?? $request->input('id_transaksi_keuangan');
        $linesInput = $request->input('lines') ?? $request->input('detail');

        if ($date !== null) $request->merge(['date' => $date]);
        if ($type !== null) $request->merge(['type' => $type]);
        if ($description !== null) $request->merge(['description' => $description]);
        if ($periodId !== null) $request->merge(['accountingPeriodId' => $periodId]);
        if ($finId !== null) $request->merge(['financeTransactionId' => $finId]);

        if (is_array($linesInput)) {
            $normalizedLines = [];
            foreach ($linesInput as $l) {
                $normalizedLines[] = [
                    'accountingAccountId' => $l['accountingAccountId'] ?? $l['id_akun_akuntansi'] ?? $l['kode_akun'] ?? null,
                    'description' => $l['description'] ?? $l['keterangan'] ?? null,
                    'debit' => $l['debit'] ?? 0,
                    'credit' => $l['credit'] ?? $l['kredit'] ?? 0,
                    'memberId' => $l['memberId'] ?? $l['id_anggota'] ?? null,
                    'loanId' => $l['loanId'] ?? $l['id_pinjaman'] ?? null,
                    'itemId' => $l['itemId'] ?? $l['id_barang'] ?? null,
                    'assetId' => $l['assetId'] ?? $l['id_aset'] ?? null,
                ];
            }
            $request->merge(['lines' => $normalizedLines]);
        }

        $rules = [
            'date' => [$partial ? 'sometimes' : 'required', 'date'],
            'type' => [$partial ? 'sometimes' : 'required', Rule::in(self::JOURNAL_TYPES)],
            'description' => [$partial ? 'sometimes' : 'required', 'string', 'max:5000'],
            'lines' => [$partial ? 'sometimes' : 'required', 'array', 'min:2'],
            'lines.*.accountingAccountId' => ['required_with:lines', 'string', 'exists:akun_akuntansi,kode'],
            'lines.*.description' => ['nullable', 'string', 'max:2000'],
            'lines.*.debit' => ['required_with:lines', 'numeric', 'min:0'],
            'lines.*.credit' => ['required_with:lines', 'numeric', 'min:0'],
            'lines.*.memberId' => ['nullable', 'integer'],
            'lines.*.loanId' => ['nullable', 'integer'],
            'lines.*.itemId' => ['nullable', 'integer'],
            'lines.*.assetId' => ['nullable', 'integer'],
        ];
        if (!$partial) {
            $rules['accountingPeriodId'] = ['required', 'integer', 'exists:periode_akuntansi,id'];
            $rules['financeTransactionId'] = ['nullable', 'integer'];
        }
        return $request->validate($rules);
    }

    protected function replaceLines(JurnalUmum $journal, array $lines): void
    {
        foreach ($lines as $line) {
            foreach (['debit', 'credit'] as $field) {
                $amount = (float) $line[$field];
                if (abs(($amount * 100) - round($amount * 100)) > 0.000001) {
                    throw ValidationException::withMessages(['lines' => 'Nominal jurnal harus menggunakan ketelitian maksimal dua angka desimal.']);
                }
            }
        }

        $accountCodes = collect($lines)->pluck('accountingAccountId')->filter()->unique();
        $accounts = AkunAkuntansi::query()->whereIn('kode', $accountCodes)->get()->keyBy('kode');
        if ($accounts->count() !== $accountCodes->count()) {
            throw ValidationException::withMessages(['lines' => 'Satu atau lebih akun jurnal tidak ditemukan.']);
        }

        $journal->detail()->delete();
        foreach ($lines as $line) {
            $journal->detail()->create([
                'id_akun_akuntansi' => $accounts[$line['accountingAccountId']]->id,
                'keterangan' => $line['description'] ?? null,
                'debit' => $line['debit'],
                'kredit' => $line['credit'],
                'id_anggota' => $line['memberId'] ?? null,
                'id_pinjaman' => $line['loanId'] ?? null,
                'id_barang' => $line['itemId'] ?? null,
                'id_aset' => $line['assetId'] ?? null,
            ]);
        }
    }

    protected function postJournalRecord(JurnalUmum $journal, int $actorId, bool $allowInactiveAccounts = false): void
    {
        if ($journal->status !== 'DRAFT') {
            throw ValidationException::withMessages(['status' => 'Hanya jurnal DRAFT yang dapat dibukukan.']);
        }
        $period = PeriodeAkuntansi::query()->lockForUpdate()->findOrFail($journal->id_periode_akuntansi);
        if ($period->status !== 'OPEN') {
            throw ValidationException::withMessages(['period' => 'Periode akuntansi tidak terbuka.']);
        }
        $this->assertDateInsidePeriod($journal->tanggal->format('Y-m-d'), $period);

        $lines = $journal->detail()->with('akun')->get();
        if ($lines->count() < 2) {
            throw ValidationException::withMessages(['lines' => 'Jurnal harus memiliki minimal dua baris.']);
        }

        $debitCents = 0;
        $creditCents = 0;
        foreach ($lines as $line) {
            if (!$line->akun || (!$allowInactiveAccounts && !$line->akun->aktif)) {
                throw ValidationException::withMessages(['lines' => 'Semua akun jurnal harus tersedia dan aktif.']);
            }
            $debit = (int) round((float) $line->debit * 100);
            $credit = (int) round((float) $line->kredit * 100);
            if ($debit < 0 || $credit < 0 || ($debit === 0 && $credit === 0) || ($debit > 0 && $credit > 0)) {
                throw ValidationException::withMessages(['lines' => 'Setiap baris harus berisi debit atau kredit positif, tidak keduanya.']);
            }
            $debitCents += $debit;
            $creditCents += $credit;
        }
        if ($debitCents !== $creditCents) {
            throw ValidationException::withMessages(['lines' => 'Jurnal tidak seimbang. Total debit dan kredit harus sama.']);
        }

        $journal->status = 'POSTED';
        $journal->diposting_oleh = $actorId;
        $journal->diposting_pada = now();
        $journal->save();
    }

    protected function assertBalancedPayload(array $lines): void
    {
        $debit = 0;
        $credit = 0;
        foreach ($lines as $line) {
            $debitValue = (float) $line['debit'];
            $creditValue = (float) $line['credit'];
            if (abs(($debitValue * 100) - round($debitValue * 100)) > 0.000001 || abs(($creditValue * 100) - round($creditValue * 100)) > 0.000001) {
                throw ValidationException::withMessages(['balances' => 'Nominal saldo awal harus menggunakan ketelitian maksimal dua angka desimal.']);
            }
            $debitAmount = (int) round($debitValue * 100);
            $creditAmount = (int) round($creditValue * 100);
            if (($debitAmount === 0 && $creditAmount === 0) || ($debitAmount > 0 && $creditAmount > 0)) {
                throw ValidationException::withMessages(['balances' => 'Setiap baris saldo awal harus memiliki debit atau kredit positif, tidak keduanya.']);
            }
            $debit += $debitAmount;
            $credit += $creditAmount;
        }
        if ($debit !== $credit) {
            throw ValidationException::withMessages(['balances' => 'Total debit saldo awal harus sama dengan total kredit.']);
        }
    }

    protected function assertDateInsidePeriod(string $date, PeriodeAkuntansi $period): void
    {
        if ($date < $period->tanggal_mulai->format('Y-m-d') || $date > $period->tanggal_selesai->format('Y-m-d')) {
            throw ValidationException::withMessages(['date' => 'Tanggal jurnal berada di luar rentang periode akuntansi.']);
        }
    }

    protected function newJournalNumber(): string
    {
        return 'JRN-' . now()->format('YmdHis') . '-' . strtoupper(Str::random(6));
    }

    protected function mapPeriod(PeriodeAkuntansi $period): array
    {
        return [
            'id' => (string) $period->id,
            'name' => $period->nama,
            'nama' => $period->nama,
            'startDate' => $period->tanggal_mulai->format('Y-m-d'),
            'tanggalMulai' => $period->tanggal_mulai->format('Y-m-d'),
            'endDate' => $period->tanggal_selesai->format('Y-m-d'),
            'tanggalSelesai' => $period->tanggal_selesai->format('Y-m-d'),
            'status' => $period->status,
            'closedBy' => $period->ditutup_oleh ? (string) $period->ditutup_oleh : null,
            'ditutupOleh' => $period->ditutup_oleh ? (string) $period->ditutup_oleh : null,
            'closedAt' => $period->ditutup_pada?->toISOString(),
            'ditutupPada' => $period->ditutup_pada?->toISOString(),
        ];
    }

    protected function mapAccount(AkunAkuntansi $account): array
    {
        return [
            'id' => $account->kode,
            'code' => $account->kode,
            'kode' => $account->kode,
            'name' => $account->nama,
            'nama' => $account->nama,
            'type' => $account->jenis,
            'jenis' => $account->jenis,
            'group' => $account->kelompok_akun,
            'kelompokAkun' => $account->kelompok_akun,
            'parentAccountId' => $account->induk?->kode,
            'idIndukAkun' => $account->induk?->kode,
            'reportPosition' => $account->posisi_laporan,
            'posisiLaporan' => $account->posisi_laporan,
            'normalBalance' => $account->saldo_normal,
            'saldoNormal' => $account->saldo_normal,
            'isActive' => (bool) $account->aktif,
            'aktif' => (bool) $account->aktif,
        ];
    }

    protected function mapJournal(JurnalUmum $journal): array
    {
        $lines = $journal->detail->map(fn (DetailJurnalUmum $line) => [
            'id' => (string) $line->id,
            'accountingAccountId' => $line->akun?->kode ?? '',
            'idAkunAkuntansi' => $line->akun?->kode ?? '',
            'description' => $line->keterangan,
            'keterangan' => $line->keterangan,
            'debit' => (float) $line->debit,
            'credit' => (float) $line->kredit,
            'kredit' => (float) $line->kredit,
            'memberId' => $line->id_anggota ? (string) $line->id_anggota : null,
            'idAnggota' => $line->id_anggota ? (string) $line->id_anggota : null,
            'loanId' => $line->id_pinjaman ? (string) $line->id_pinjaman : null,
            'idPinjaman' => $line->id_pinjaman ? (string) $line->id_pinjaman : null,
            'itemId' => $line->id_barang ? (string) $line->id_barang : null,
            'idBarang' => $line->id_barang ? (string) $line->id_barang : null,
            'assetId' => $line->id_aset ? (string) $line->id_aset : null,
            'idAset' => $line->id_aset ? (string) $line->id_aset : null,
        ])->values();

        return [
            'id' => (string) $journal->id,
            'number' => $journal->nomor,
            'nomor' => $journal->nomor,
            'accountingPeriodId' => (string) $journal->id_periode_akuntansi,
            'idPeriodeAkuntansi' => (string) $journal->id_periode_akuntansi,
            'date' => $journal->tanggal->format('Y-m-d'),
            'tanggal' => $journal->tanggal->format('Y-m-d'),
            'type' => $journal->jenis,
            'jenis' => $journal->jenis,
            'description' => $journal->keterangan,
            'keterangan' => $journal->keterangan,
            'financeTransactionId' => $journal->id_transaksi_keuangan ? (string) $journal->id_transaksi_keuangan : null,
            'idTransaksiKeuangan' => $journal->id_transaksi_keuangan ? (string) $journal->id_transaksi_keuangan : null,
            'status' => $journal->status,
            'createdBy' => (string) $journal->dibuat_oleh,
            'dibuatOleh' => (string) $journal->dibuat_oleh,
            'postedBy' => $journal->diposting_oleh ? (string) $journal->diposting_oleh : null,
            'dipostingOleh' => $journal->diposting_oleh ? (string) $journal->diposting_oleh : null,
            'postedAt' => $journal->diposting_pada?->toISOString(),
            'dipostingPada' => $journal->diposting_pada?->toISOString(),
            'cancelledBy' => $journal->dibatalkan_oleh ? (string) $journal->dibatalkan_oleh : null,
            'dibatalkanOleh' => $journal->dibatalkan_oleh ? (string) $journal->dibatalkan_oleh : null,
            'cancelledAt' => $journal->dibatalkan_pada?->toISOString(),
            'dibatalkanPada' => $journal->dibatalkan_pada?->toISOString(),
            'lines' => $lines,
            'detail' => $lines,
            'totalDebit' => round($lines->sum('debit'), 2),
            'totalCredit' => round($lines->sum('credit'), 2),
            'totalKredit' => round($lines->sum('credit'), 2),
        ];
    }

    protected function accountTotals(string $date)
    {
        return DB::table('detail_jurnal_umum as l')
            ->join('jurnal_umum as j', 'j.id', '=', 'l.id_jurnal_umum')
            ->whereNotNull('j.diposting_pada')
            ->whereDate('j.tanggal', '<=', $date)
            ->groupBy('l.id_akun_akuntansi')
            ->selectRaw('l.id_akun_akuntansi, SUM(l.debit) as debit, SUM(l.kredit) as credit')
            ->get()->keyBy('id_akun_akuntansi')
            ->map(fn ($row) => ['debit' => (float) $row->debit, 'credit' => (float) $row->credit]);
    }

    protected function periodAccountTotals(string $start, string $end, ?array $types = null)
    {
        $query = DB::table('detail_jurnal_umum as l')
            ->join('jurnal_umum as j', 'j.id', '=', 'l.id_jurnal_umum')
            ->whereNotNull('j.diposting_pada')
            ->whereDate('j.tanggal', '>=', $start)
            ->whereDate('j.tanggal', '<=', $end);
        if ($types !== null) $query->whereIn('j.jenis', $types);
        return $query->groupBy('l.id_akun_akuntansi')
            ->selectRaw('l.id_akun_akuntansi, SUM(l.debit) as debit, SUM(l.kredit) as credit')
            ->get()->keyBy('id_akun_akuntansi')
            ->map(fn ($row) => ['debit' => (float) $row->debit, 'credit' => (float) $row->credit]);
    }

    protected function openingAccountTotals(string $start, string $end)
    {
        return DB::table('detail_jurnal_umum as l')
            ->join('jurnal_umum as j', 'j.id', '=', 'l.id_jurnal_umum')
            ->whereNotNull('j.diposting_pada')
            ->where('j.jenis', 'OPENING_BALANCE')
            ->whereDate('j.tanggal', '>=', $start)
            ->whereDate('j.tanggal', '<=', $end)
            ->groupBy('l.id_akun_akuntansi')
            ->selectRaw('l.id_akun_akuntansi, SUM(l.debit) as debit, SUM(l.kredit) as credit')
            ->get()->keyBy('id_akun_akuntansi')
            ->map(fn ($row) => ['debit' => (float) $row->debit, 'credit' => (float) $row->credit]);
    }

    protected function balanceByCodeFromAnyType(string $code, $totals): float
    {
        $account = AkunAkuntansi::query()->where('kode', $code)->first();
        if (!$account) return 0.0;
        return $this->normalBalanceAmount($account, $totals->get($account->id, ['debit' => 0, 'credit' => 0]));
    }

    protected function normalBalanceAmount(AkunAkuntansi $account, array $amounts): float
    {
        $debit = (float) ($amounts['debit'] ?? 0);
        $credit = (float) ($amounts['credit'] ?? 0);
        return round($account->saldo_normal === 'DEBIT' ? $debit - $credit : $credit - $debit, 2);
    }

    protected function periodNetIncome($totals): float
    {
        $net = 0.0;
        foreach (AkunAkuntansi::query()->whereIn('jenis', ['REVENUE', 'EXPENSE'])->get() as $account) {
            $amounts = $totals->get($account->id, ['debit' => 0, 'credit' => 0]);
            $net += $account->jenis === 'REVENUE'
                ? (float) $amounts['credit'] - (float) $amounts['debit']
                : (float) $amounts['credit'] - (float) $amounts['debit'];
        }
        return round($net, 2);
    }

    protected function accountLineQuery(int $accountId)
    {
        return DB::table('detail_jurnal_umum as l')
            ->join('jurnal_umum as j', 'j.id', '=', 'l.id_jurnal_umum')
            ->where('l.id_akun_akuntansi', $accountId)
            ->whereNotNull('j.diposting_pada')
            ->select([
                'l.id', 'l.debit', 'l.kredit', 'l.keterangan as line_description',
                'j.tanggal', 'j.nomor', 'j.keterangan as journal_description',
            ]);
    }

    protected function ensureClosingJournal(PeriodeAkuntansi $period, int $actorId): void
    {
        $hasClosing = $period->jurnal()->where('jenis', 'CLOSING')->where('status', 'POSTED')->exists();
        if ($hasClosing) {
            return;
        }

        $start = $period->tanggal_mulai->format('Y-m-d');
        $end = $period->tanggal_selesai->format('Y-m-d');
        $totals = $this->periodAccountTotals($start, $end, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $accounts = AkunAkuntansi::query()->whereIn('jenis', ['REVENUE', 'EXPENSE'])->get();
        $shuAccount = AkunAkuntansi::query()->where('kode', '3401')->first();
        if (!$shuAccount) {
            return;
        }

        $lines = [];
        $totalDebit = 0.0;
        $totalCredit = 0.0;

        foreach ($accounts as $acc) {
            $amt = $totals->get($acc->id, ['debit' => 0.0, 'credit' => 0.0]);
            $net = round((float) $amt['credit'] - (float) $amt['debit'], 2);
            if (abs($net) < 0.01) {
                continue;
            }
            if ($net > 0) {
                // Saldo kredit (Pendapatan) -> Debit untuk menutup
                $lines[] = [
                    'id_akun_akuntansi' => $acc->id,
                    'keterangan' => 'Penutupan akun ' . $acc->nama,
                    'debit' => $net,
                    'kredit' => 0,
                ];
                $totalDebit += $net;
            } else {
                // Saldo debit (Beban) -> Kredit untuk menutup
                $absNet = abs($net);
                $lines[] = [
                    'id_akun_akuntansi' => $acc->id,
                    'keterangan' => 'Penutupan akun ' . $acc->nama,
                    'debit' => 0,
                    'kredit' => $absNet,
                ];
                $totalCredit += $absNet;
            }
        }

        if (empty($lines)) {
            return;
        }

        $diff = round($totalDebit - $totalCredit, 2);
        if ($diff > 0) {
            $lines[] = [
                'id_akun_akuntansi' => $shuAccount->id,
                'keterangan' => 'Pemindahan SHU Tahun Berjalan ke Ekuitas',
                'debit' => 0,
                'kredit' => $diff,
            ];
        } elseif ($diff < 0) {
            $lines[] = [
                'id_akun_akuntansi' => $shuAccount->id,
                'keterangan' => 'Pemindahan Defisit Tahun Berjalan ke Ekuitas',
                'debit' => abs($diff),
                'kredit' => 0,
            ];
        }

        try {
            $closing = JurnalUmum::create([
                'nomor' => 'JRN-CLS-' . substr($end, 0, 4) . '-' . strtoupper(Str::random(4)),
                'id_periode_akuntansi' => $period->id,
                'tanggal' => $end,
                'jenis' => 'CLOSING',
                'keterangan' => 'Jurnal Penutup Akhir Periode ' . $period->nama,
                'status' => 'POSTED',
                'dibuat_oleh' => $actorId,
                'diposting_oleh' => $actorId,
                'diposting_pada' => now(),
            ]);
            foreach ($lines as $l) {
                $closing->detail()->create($l);
            }
        } catch (\Throwable $e) {
            \App\Services\NomorUnikService::syncSequence('jurnal_umum', 'id');
            \App\Services\NomorUnikService::syncSequence('detail_jurnal_umum', 'id');
        }
    }
}
