<?php

namespace App\Http\Controllers\Akuntansi;

use App\Http\Controllers\Controller;
use App\Models\Akuntansi\AccountingAccount;
use App\Models\Akuntansi\AccountingPeriod;
use App\Models\Akuntansi\GeneralJournal;
use App\Models\Akuntansi\GeneralJournalLine;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class AccountingController extends Controller
{
    private const ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];
    private const PERIOD_STATUSES = ['DRAFT', 'OPEN', 'CLOSED', 'LOCKED'];
    private const JOURNAL_TYPES = ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'OPENING_BALANCE', 'CLOSING', 'CORRECTION'];

    public function periods(): JsonResponse
    {
        $items = AccountingPeriod::query()
            ->orderByDesc('start_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (AccountingPeriod $item) => $this->mapPeriod($item));

        return response()->json(['data' => $items]);
    }

    public function storePeriod(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'startDate' => ['required', 'date'],
            'endDate' => ['required', 'date', 'after_or_equal:startDate'],
        ]);

        $period = DB::transaction(function () use ($data) {
            $overlap = AccountingPeriod::query()
                ->whereDate('start_date', '<=', $data['endDate'])
                ->whereDate('end_date', '>=', $data['startDate'])
                ->lockForUpdate()
                ->exists();

            if ($overlap) {
                throw ValidationException::withMessages([
                    'startDate' => 'Rentang periode bertumpang tindih dengan periode yang sudah ada.',
                ]);
            }

            return AccountingPeriod::create([
                'name' => $data['name'],
                'start_date' => $data['startDate'],
                'end_date' => $data['endDate'],
                'status' => 'OPEN',
            ]);
        });

        return response()->json(['data' => $this->mapPeriod($period)], 201);
    }

    public function updatePeriod(Request $request, int $id): JsonResponse
    {
        $period = AccountingPeriod::query()->findOrFail($id);
        if ($period->status !== 'OPEN' && $period->status !== 'DRAFT') {
            throw ValidationException::withMessages(['status' => 'Periode yang sudah ditutup atau dikunci tidak dapat diubah.']);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'startDate' => ['sometimes', 'required', 'date'],
            'endDate' => ['sometimes', 'required', 'date'],
        ]);

        $start = $data['startDate'] ?? $period->start_date->format('Y-m-d');
        $end = $data['endDate'] ?? $period->end_date->format('Y-m-d');
        if (strtotime($end) < strtotime($start)) {
            throw ValidationException::withMessages(['endDate' => 'Tanggal akhir harus sama dengan atau setelah tanggal mulai.']);
        }

        $overlap = AccountingPeriod::query()
            ->where('id', '<>', $period->getKey())
            ->whereDate('start_date', '<=', $end)
            ->whereDate('end_date', '>=', $start)
            ->exists();
        if ($overlap) {
            throw ValidationException::withMessages(['startDate' => 'Rentang periode bertumpang tindih dengan periode yang sudah ada.']);
        }

        $hasOutOfRangeJournal = $period->journals()
            ->where(fn (Builder $builder) => $builder->whereDate('date', '<', $start)->orWhereDate('date', '>', $end))
            ->exists();
        if ($hasOutOfRangeJournal) {
            throw ValidationException::withMessages(['startDate' => 'Rentang periode tidak dapat diubah karena terdapat jurnal di luar rentang baru.']);
        }

        $period->fill([
            'name' => $data['name'] ?? $period->name,
            'start_date' => $start,
            'end_date' => $end,
        ])->save();

        return response()->json(['data' => $this->mapPeriod($period->fresh())]);
    }

    public function closePeriod(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['lock' => ['sometimes', 'boolean']]);

        $period = DB::transaction(function () use ($id, $data, $request) {
            $period = AccountingPeriod::query()->lockForUpdate()->findOrFail($id);
            if (!in_array($period->status, ['OPEN', 'DRAFT'], true)) {
                throw ValidationException::withMessages(['status' => 'Periode sudah ditutup atau dikunci.']);
            }

            $hasDraft = $period->journals()->where('status', 'DRAFT')->exists();
            if ($hasDraft) {
                throw ValidationException::withMessages(['status' => 'Masih terdapat jurnal draft. Posting atau batalkan jurnal draft sebelum menutup periode.']);
            }

            $period->status = !empty($data['lock']) ? 'LOCKED' : 'CLOSED';
            $period->closed_by = $request->user('api')?->getAuthIdentifier();
            $period->closed_at = now();
            $period->save();

            return $period;
        });

        return response()->json(['data' => $this->mapPeriod($period)]);
    }

    public function reopenPeriod(Request $request, int $id): JsonResponse
    {
        $period = DB::transaction(function () use ($id) {
            $period = AccountingPeriod::query()->lockForUpdate()->findOrFail($id);
            if ($period->status !== 'CLOSED') {
                throw ValidationException::withMessages(['status' => 'Hanya periode berstatus CLOSED yang dapat dibuka kembali. Periode LOCKED memerlukan prosedur pembukaan khusus.']);
            }

            $period->status = 'OPEN';
            $period->closed_by = null;
            $period->closed_at = null;
            $period->save();

            return $period;
        });

        return response()->json(['data' => $this->mapPeriod($period)]);
    }

    public function saveOpeningBalances(Request $request, int $periodId): JsonResponse
    {
        $data = $request->validate([
            'balances' => ['required', 'array', 'min:2'],
            'balances.*.accountId' => ['required', 'string', 'distinct', 'exists:accounting_accounts,code'],
            'balances.*.debit' => ['required', 'numeric', 'min:0'],
            'balances.*.credit' => ['required', 'numeric', 'min:0'],
        ]);

        $journal = DB::transaction(function () use ($periodId, $data, $request) {
            $period = AccountingPeriod::query()->lockForUpdate()->findOrFail($periodId);
            if ($period->status !== 'OPEN') {
                throw ValidationException::withMessages(['periodId' => 'Saldo awal hanya dapat dicatat pada periode OPEN.']);
            }
            $hasEarlierPostedJournal = GeneralJournal::query()
                ->whereNotNull('posted_at')
                ->whereDate('date', '<', $period->start_date->format('Y-m-d'))
                ->exists();
            if ($hasEarlierPostedJournal) {
                throw ValidationException::withMessages(['balances' => 'Saldo awal hanya dapat dimasukkan pada awal pembukuan koperasi. Neraca berikutnya bersifat kumulatif dan membawa saldo tahun sebelumnya.']);
            }
            if ($period->journals()->where('type', 'OPENING_BALANCE')->whereNotNull('posted_at')->exists()) {
                throw ValidationException::withMessages(['balances' => 'Saldo awal untuk periode ini sudah dibukukan.']);
            }

            $lines = collect($data['balances'])->map(fn ($line) => [
                'accountingAccountId' => $line['accountId'],
                'debit' => $line['debit'],
                'credit' => $line['credit'],
            ])->all();
            $this->assertBalancedPayload($lines);

            $journal = GeneralJournal::create([
                'number' => $this->newJournalNumber(),
                'accounting_period_id' => $period->id,
                'date' => $period->start_date,
                'type' => 'OPENING_BALANCE',
                'description' => 'Pencatatan saldo awal periode ' . $period->name,
                'status' => 'DRAFT',
                'created_by' => $request->user('api')->getAuthIdentifier(),
            ]);
            $this->replaceLines($journal, $lines);
            $this->postJournalRecord($journal, $request->user('api')->getAuthIdentifier());

            return $journal->fresh(['period', 'lines.account']);
        });

        return response()->json(['data' => $this->mapJournal($journal)], 201);
    }

    public function accounts(Request $request): JsonResponse
    {
        $query = AccountingAccount::query()->with('parent');
        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $query->where(fn (Builder $builder) => $builder
                ->where('code', 'like', "%{$search}%")
                ->orWhere('name', 'like', "%{$search}%")
                ->orWhere('account_group', 'like', "%{$search}%"));
        }
        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        }
        if ($request->has('activeOnly')) {
            $activeOnly = filter_var($request->query('activeOnly'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($activeOnly !== null) {
                $query->where('is_active', $activeOnly);
            }
        }

        $items = $query->orderBy('code')->get()->map(fn (AccountingAccount $account) => $this->mapAccount($account));
        return response()->json(['data' => $items]);
    }

    public function storeAccount(Request $request): JsonResponse
    {
        $data = $this->validateAccount($request);
        $account = AccountingAccount::create($this->accountAttributes($data));
        return response()->json(['data' => $this->mapAccount($account->fresh('parent'))], 201);
    }

    public function updateAccount(Request $request, string $id): JsonResponse
    {
        $account = AccountingAccount::query()->where('code', $id)->firstOrFail();
        $data = $this->validateAccount($request, (int) $account->id);
        $data['id'] = $account->code;
        if ($data['code'] !== $account->code && $account->journalLines()->exists()) {
            throw ValidationException::withMessages(['code' => 'Kode akun tidak dapat diubah karena sudah digunakan dalam jurnal.']);
        }
        if (!$data['isActive'] && $account->journalLines()->exists()) {
            // Penonaktifan diperbolehkan; akun historis tetap tersimpan.
        }
        $account->fill($this->accountAttributes($data))->save();
        return response()->json(['data' => $this->mapAccount($account->fresh('parent'))]);
    }

    public function journals(Request $request): JsonResponse
    {
        $query = GeneralJournal::query()->with(['period', 'lines.account']);
        if ($request->filled('from')) $query->whereDate('date', '>=', $request->query('from'));
        if ($request->filled('to')) $query->whereDate('date', '<=', $request->query('to'));
        if ($request->filled('status')) $query->where('status', $request->query('status'));
        if ($request->filled('periodId')) $query->where('accounting_period_id', $request->query('periodId'));

        $items = $query->orderByDesc('date')->orderByDesc('id')->limit(500)
            ->get()->map(fn (GeneralJournal $journal) => $this->mapJournal($journal));
        return response()->json(['data' => $items]);
    }

    public function showJournal(int $id): JsonResponse
    {
        $journal = GeneralJournal::query()->with(['period', 'lines.account'])->findOrFail($id);
        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function storeJournal(Request $request): JsonResponse
    {
        $data = $this->validateJournal($request);
        $journal = DB::transaction(function () use ($data, $request) {
            $period = AccountingPeriod::query()->lockForUpdate()->findOrFail($data['accountingPeriodId']);
            if ($period->status !== 'OPEN') {
                throw ValidationException::withMessages(['accountingPeriodId' => 'Jurnal hanya dapat dibuat pada periode OPEN.']);
            }
            $this->assertDateInsidePeriod($data['date'], $period);

            $journal = GeneralJournal::create([
                'number' => $this->newJournalNumber(),
                'accounting_period_id' => $period->id,
                'date' => $data['date'],
                'type' => $data['type'],
                'description' => $data['description'],
                'finance_transaction_id' => $data['financeTransactionId'] ?? null,
                'status' => 'DRAFT',
                'created_by' => $request->user('api')->getAuthIdentifier(),
            ]);
            $this->replaceLines($journal, $data['lines']);
            return $journal->fresh(['period', 'lines.account']);
        });

        return response()->json(['data' => $this->mapJournal($journal)], 201);
    }

    public function updateJournal(Request $request, int $id): JsonResponse
    {
        $data = $this->validateJournal($request, true);
        $journal = DB::transaction(function () use ($id, $data) {
            $journal = GeneralJournal::query()->lockForUpdate()->findOrFail($id);
            if ($journal->status !== 'DRAFT') {
                throw ValidationException::withMessages(['status' => 'Hanya jurnal DRAFT yang dapat diubah. Jurnal yang sudah dibukukan harus dikoreksi melalui jurnal pembalik.']);
            }

            $period = AccountingPeriod::query()->lockForUpdate()->findOrFail($journal->accounting_period_id);
            if ($period->status !== 'OPEN') {
                throw ValidationException::withMessages(['accountingPeriodId' => 'Periode jurnal tidak lagi terbuka.']);
            }
            $date = $data['date'] ?? $journal->date->format('Y-m-d');
            $this->assertDateInsidePeriod($date, $period);

            $journal->fill([
                'date' => $date,
                'type' => $data['type'] ?? $journal->type,
                'description' => $data['description'] ?? $journal->description,
            ])->save();
            if (array_key_exists('lines', $data)) {
                $this->replaceLines($journal, $data['lines']);
            }
            return $journal->fresh(['period', 'lines.account']);
        });

        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function postJournal(Request $request, int $id): JsonResponse
    {
        $journal = DB::transaction(function () use ($id, $request) {
            $journal = GeneralJournal::query()->lockForUpdate()->findOrFail($id);
            $this->postJournalRecord($journal, $request->user('api')->getAuthIdentifier());
            return $journal->fresh(['period', 'lines.account']);
        });

        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function cancelJournal(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:2000']]);
        $journal = DB::transaction(function () use ($id, $data, $request) {
            $actorId = $request->user('api')->getAuthIdentifier();
            $journal = GeneralJournal::query()->with('lines')->lockForUpdate()->findOrFail($id);
            if ($journal->status === 'CANCELLED') {
                throw ValidationException::withMessages(['status' => 'Jurnal sudah dibatalkan.']);
            }

            if ($journal->status === 'DRAFT') {
                $journal->status = 'CANCELLED';
                $journal->cancelled_at = now();
                $journal->cancelled_by = $actorId;
                $journal->finance_transaction_id = null;
                $journal->cancellation_reason = $data['reason'];
                $journal->save();
                return $journal->fresh(['period', 'lines.account']);
            }

            if (!$journal->posted_at) {
                throw ValidationException::withMessages(['status' => 'Jurnal tidak memiliki waktu pembukuan yang valid.']);
            }

            $today = now()->toDateString();
            $period = AccountingPeriod::query()
                ->where('status', 'OPEN')
                ->whereDate('start_date', '<=', $today)
                ->whereDate('end_date', '>=', $today)
                ->lockForUpdate()
                ->first();
            if (!$period) {
                throw ValidationException::withMessages(['period' => 'Tidak ada periode OPEN yang mencakup tanggal hari ini untuk mencatat jurnal pembalik.']);
            }

            $reversal = GeneralJournal::create([
                'number' => $this->newJournalNumber(),
                'accounting_period_id' => $period->id,
                'date' => $today,
                'type' => 'CORRECTION',
                'description' => 'Jurnal pembalik dari ' . $journal->number . ': ' . $data['reason'],
                // Relasi transaksi keuangan tetap berada pada jurnal asal; reversal ditautkan melalui reversal_of_id.
                'finance_transaction_id' => null,
                'status' => 'POSTED',
                'created_by' => $actorId,
                'posted_by' => $actorId,
                'posted_at' => now(),
                'reversal_of_id' => $journal->id,
            ]);

            foreach ($journal->lines as $line) {
                $reversal->lines()->create([
                    'accounting_account_id' => $line->accounting_account_id,
                    'description' => 'Pembalik: ' . ($line->description ?: $journal->description),
                    'debit' => $line->credit,
                    'credit' => $line->debit,
                    'member_id' => $line->member_id,
                    'loan_id' => $line->loan_id,
                    'item_id' => $line->item_id,
                    'asset_id' => $line->asset_id,
                ]);
            }

            // Status CANCELLED tidak menghapus efek jurnal asal dari laporan:
            // laporan tetap memasukkan semua jurnal yang pernah memiliki posted_at.
            $journal->status = 'CANCELLED';
            $journal->cancelled_at = now();
            $journal->cancelled_by = $actorId;
            $journal->cancellation_reason = $data['reason'];
            $journal->save();

            return $journal->fresh(['period', 'lines.account']);
        });

        return response()->json(['data' => $this->mapJournal($journal)]);
    }

    public function trialBalance(Request $request): JsonResponse
    {
        $data = $request->validate(['date' => ['required', 'date']]);
        $totals = $this->accountTotals($data['date']);
        $rows = AccountingAccount::query()->orderBy('code')->get()->map(function (AccountingAccount $account) use ($totals) {
            $amounts = $totals->get($account->id, ['debit' => 0, 'credit' => 0]);
            $net = (int) round(($amounts['debit'] - $amounts['credit']) * 100);
            return [
                'accountingAccountId' => $account->code,
                'accountCode' => $account->code,
                'accountName' => $account->name,
                'debit' => max($net, 0) / 100,
                'credit' => max(-$net, 0) / 100,
                'balance' => $this->normalBalanceAmount($account, $amounts),
            ];
        });

        return response()->json(['data' => [
            'asOfDate' => $data['date'],
            'rows' => $rows,
            'totalDebit' => $rows->sum('debit'),
            'totalCredit' => $rows->sum('credit'),
        ]]);
    }

    public function profitAndLoss(Request $request): JsonResponse
    {
        $data = $request->validate(['year' => ['required', 'integer', 'min:1900', 'max:2200']]);
        $year = (int) $data['year'];
        $start = sprintf('%04d-01-01', $year);
        $end = sprintf('%04d-12-31', $year);
        $current = $this->periodAccountTotals($start, $end, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $previous = $this->periodAccountTotals(sprintf('%04d-01-01', $year - 1), sprintf('%04d-12-31', $year - 1), ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $opening = $this->openingAccountTotals($start, $end);
        $ending = $this->accountTotals($end);
        $accounts = AccountingAccount::query()->whereIn('type', ['REVENUE', 'EXPENSE'])->orderBy('code')->get();
        $byCode = $accounts->keyBy('code');

        $balanceByCode = function (string $code, $totals) use ($byCode): float {
            $account = $byCode->get($code);
            if (!$account) return 0.0;
            return $this->normalBalanceAmount($account, $totals->get($account->id, ['debit' => 0, 'credit' => 0]));
        };

        // Kode akun berikut adalah kode yang sudah dipakai pada accountingEngine.ts dan seedLedger.ts.
        $penjualan = max(0, $balanceByCode('4101', $current));
        $hpp = max(0, $balanceByCode('5101', $current));
        $persediaanAwal = max(0, $balanceByCodeFromAnyType('1301', $opening));
        $persediaanAkhir = max(0, $balanceByCodeFromAnyType('1301', $ending));
        $pembelian = round($persediaanAkhir - $persediaanAwal + $hpp, 2);
        $jasaPinjaman = max(0, $balanceByCode('4201', $current));
        $pendapatanLain = 0.0;
        $partisipasi = 0.0;
        $bebanUsaha = [];
        $jumlahBeban = 0.0;
        $pajak = max(0, $balanceByCode('7101', $current));

        foreach ($accounts as $account) {
            $amounts = $current->get($account->id, ['debit' => 0, 'credit' => 0]);
            $value = max(0, $this->normalBalanceAmount($account, $amounts));
            if ($account->type === 'REVENUE') {
                if (Str::contains(Str::lower($account->account_group . ' ' . $account->name), 'partisipasi')) {
                    $partisipasi += $value;
                } elseif (!in_array($account->code, ['4101', '4201'], true)) {
                    $pendapatanLain += $value;
                }
                continue;
            }

            if (in_array($account->code, ['5101', '7101'], true)) continue;
            if ($value === 0.0) continue;
            $bebanUsaha[] = [
                'akun' => $account->name,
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
        $data = $request->validate(['date' => ['required', 'date']]);
        $date = $data['date'];
        $previousDate = ((int) substr($date, 0, 4) - 1) . '-12-31';
        $currentTotals = $this->accountTotals($date);
        $previousTotals = $this->accountTotals($previousDate);
        $currentYearStart = date('Y-01-01', strtotime($date));
        $previousYearStart = date('Y-01-01', strtotime($previousDate));
        $currentPL = $this->periodAccountTotals($currentYearStart, $date, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);
        $previousPL = $this->periodAccountTotals($previousYearStart, $previousDate, ['TRANSACTION', 'ADJUSTMENT', 'DEPRECIATION', 'CORRECTION']);

        $accounts = AccountingAccount::query()
            ->whereIn('type', ['ASSET', 'LIABILITY', 'EQUITY'])
            ->where('report_position', 'BALANCE_SHEET')
            ->orderBy('code')->get();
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
            if ($account->type === 'ASSET' && $account->normal_balance === 'CREDIT') {
                $current *= -1;
                $previous *= -1;
            }
            $currentRows[] = ['akun' => $account->name, 'currentYear' => $current, 'previousYear' => $previous];
            $previousRows[] = ['akun' => $account->name, 'currentYear' => $previous, 'previousYear' => $previous];
            $row = ['code' => $account->code, 'name' => $account->name, 'current' => $current, 'previous' => $previous];

            if ($account->type === 'ASSET') {
                $assetRows[] = $row;
                $totalAssets += $current;
                $previousAssets += $previous;
            } elseif ($account->type === 'LIABILITY') {
                $liabilityRows[] = $row;
                $totalLiabilities += $current;
                $previousLiabilities += $previous;
            } elseif ($account->type === 'EQUITY') {
                $equityRows[] = $row;
                $totalEquity += $current;
                $previousEquity += $previous;
            }
        }

        // SHU berjalan ditampilkan sebagai ekuitas sampai jurnal penutupan diposting.
        $hasCurrentClosing = GeneralJournal::query()
            ->where('type', 'CLOSING')->whereNotNull('posted_at')
            ->whereDate('date', '>=', $currentYearStart)->whereDate('date', '<=', $date)->exists();
        $hasPreviousClosing = GeneralJournal::query()
            ->where('type', 'CLOSING')->whereNotNull('posted_at')
            ->whereDate('date', '>=', $previousYearStart)->whereDate('date', '<=', $previousDate)->exists();
        $currentNetIncome = $hasCurrentClosing ? 0.0 : $this->periodNetIncome($currentPL);
        $previousNetIncome = $hasPreviousClosing ? 0.0 : $this->periodNetIncome($previousPL);
        if (!$hasCurrentClosing) {
            $currentRows[] = ['akun' => 'SHU Tahun Berjalan', 'currentYear' => $currentNetIncome, 'previousYear' => $previousNetIncome];
            $equityRows[] = ['code' => '3999', 'name' => 'SHU Tahun Berjalan', 'current' => $currentNetIncome, 'previous' => $previousNetIncome];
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
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);
        $account = AccountingAccount::query()->where('code', $accountId)->firstOrFail();
        $accountId = (int) $account->id;
        $from = $data['from'] ?? '1900-01-01';
        $to = $data['to'] ?? now()->toDateString();
        $openingRows = $this->accountLineQuery($accountId)
            ->whereDate('j.date', '<', $from)
            ->selectRaw('COALESCE(SUM(l.debit), 0) as debit, COALESCE(SUM(l.credit), 0) as credit')
            ->first();
        $openingBalance = $this->normalBalanceAmount($account, [
            'debit' => $openingRows->debit ?? 0,
            'credit' => $openingRows->credit ?? 0,
        ]);

        $lines = $this->accountLineQuery($accountId)
            ->whereDate('j.date', '>=', $from)
            ->whereDate('j.date', '<=', $to)
            ->orderBy('j.date')->orderBy('j.number')->orderBy('l.id')
            ->get();

        $balance = $openingBalance;
        $movements = $lines->map(function ($line) use (&$balance, $account) {
            $debit = (float) $line->debit;
            $credit = (float) $line->credit;
            $balance += $account->normal_balance === 'DEBIT' ? $debit - $credit : $credit - $debit;
            return [
                'date' => $line->date,
                'journalNumber' => $line->number,
                'description' => $line->line_description ?: $line->journal_description,
                'debit' => $debit,
                'credit' => $credit,
                'balance' => round($balance, 2),
            ];
        });

        return response()->json(['data' => [
            'account' => $this->mapAccount($account),
            'openingBalance' => round($openingBalance, 2),
            'movements' => $movements,
        ]]);
    }

    private function validateAccount(Request $request, ?int $id = null): array
    {
        $uniqueCode = Rule::unique('accounting_accounts', 'code');
        if ($id) $uniqueCode = $uniqueCode->ignore($id);

        return $request->validate([
            'code' => ['required', 'string', 'max:40', $uniqueCode],
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(self::ACCOUNT_TYPES)],
            'group' => ['required', 'string', 'max:100'],
            'parentAccountId' => ['nullable', 'string', 'exists:accounting_accounts,code'],
            'reportPosition' => ['required', Rule::in(['BALANCE_SHEET', 'PHU', 'RELATED'])],
            'normalBalance' => ['required', Rule::in(['DEBIT', 'CREDIT'])],
            'isActive' => ['required', 'boolean'],
        ]);
    }

    private function accountAttributes(array $data): array
    {
        if (!empty($data['parentAccountId']) && isset($data['id'])) {
            $parentId = AccountingAccount::query()->where('code', $data['parentAccountId'])->value('id');
            if ((int) $parentId === (int) AccountingAccount::query()->where('code', $data['id'])->value('id')) {
                throw ValidationException::withMessages(['parentAccountId' => 'Akun tidak dapat menjadi induk bagi dirinya sendiri.']);
            }
        }

        return [
            'code' => $data['code'],
            'name' => $data['name'],
            'type' => $data['type'],
            'account_group' => $data['group'],
            'parent_account_id' => !empty($data['parentAccountId'])
                ? AccountingAccount::query()->where('code', $data['parentAccountId'])->value('id')
                : null,
            'report_position' => $data['reportPosition'],
            'normal_balance' => $data['normalBalance'],
            'is_active' => $data['isActive'],
        ];
    }

    private function validateJournal(Request $request, bool $partial = false): array
    {
        $rules = [
            'date' => [$partial ? 'sometimes' : 'required', 'date'],
            'type' => [$partial ? 'sometimes' : 'required', Rule::in(self::JOURNAL_TYPES)],
            'description' => [$partial ? 'sometimes' : 'required', 'string', 'max:5000'],
            'lines' => [$partial ? 'sometimes' : 'required', 'array', 'min:2'],
            'lines.*.accountingAccountId' => ['required_with:lines', 'string', 'exists:accounting_accounts,code'],
            'lines.*.description' => ['nullable', 'string', 'max:2000'],
            'lines.*.debit' => ['required_with:lines', 'numeric', 'min:0'],
            'lines.*.credit' => ['required_with:lines', 'numeric', 'min:0'],
            'lines.*.memberId' => ['nullable', 'integer'],
            'lines.*.loanId' => ['nullable', 'integer'],
            'lines.*.itemId' => ['nullable', 'integer'],
            'lines.*.assetId' => ['nullable', 'integer'],
        ];
        if (!$partial) {
            $rules['accountingPeriodId'] = ['required', 'integer', 'exists:accounting_periods,id'];
            $rules['financeTransactionId'] = ['nullable', 'integer'];
        }
        return $request->validate($rules);
    }

    private function replaceLines(GeneralJournal $journal, array $lines): void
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
        $accounts = AccountingAccount::query()->whereIn('code', $accountCodes)->get()->keyBy('code');
        if ($accounts->count() !== $accountCodes->count()) {
            throw ValidationException::withMessages(['lines' => 'Satu atau lebih akun jurnal tidak ditemukan.']);
        }

        $journal->lines()->delete();
        foreach ($lines as $line) {
            $journal->lines()->create([
                'accounting_account_id' => $accounts[$line['accountingAccountId']]->id,
                'description' => $line['description'] ?? null,
                'debit' => $line['debit'],
                'credit' => $line['credit'],
                'member_id' => $line['memberId'] ?? null,
                'loan_id' => $line['loanId'] ?? null,
                'item_id' => $line['itemId'] ?? null,
                'asset_id' => $line['assetId'] ?? null,
            ]);
        }
    }

    private function postJournalRecord(GeneralJournal $journal, int $actorId, bool $allowInactiveAccounts = false): void
    {
        if ($journal->status !== 'DRAFT') {
            throw ValidationException::withMessages(['status' => 'Hanya jurnal DRAFT yang dapat dibukukan.']);
        }
        $period = AccountingPeriod::query()->lockForUpdate()->findOrFail($journal->accounting_period_id);
        if ($period->status !== 'OPEN') {
            throw ValidationException::withMessages(['period' => 'Periode akuntansi tidak terbuka.']);
        }
        $this->assertDateInsidePeriod($journal->date->format('Y-m-d'), $period);

        $lines = $journal->lines()->with('account')->get();
        if ($lines->count() < 2) {
            throw ValidationException::withMessages(['lines' => 'Jurnal harus memiliki minimal dua baris.']);
        }

        $debitCents = 0;
        $creditCents = 0;
        foreach ($lines as $line) {
            if (!$line->account || (!$allowInactiveAccounts && !$line->account->is_active)) {
                throw ValidationException::withMessages(['lines' => 'Semua akun jurnal harus tersedia dan aktif.']);
            }
            $debit = (int) round((float) $line->debit * 100);
            $credit = (int) round((float) $line->credit * 100);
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
        $journal->posted_by = $actorId;
        $journal->posted_at = now();
        $journal->save();
    }

    private function assertBalancedPayload(array $lines): void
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

    private function assertDateInsidePeriod(string $date, AccountingPeriod $period): void
    {
        if ($date < $period->start_date->format('Y-m-d') || $date > $period->end_date->format('Y-m-d')) {
            throw ValidationException::withMessages(['date' => 'Tanggal jurnal berada di luar rentang periode akuntansi.']);
        }
    }

    private function newJournalNumber(): string
    {
        return 'JRN-' . now()->format('YmdHis') . '-' . strtoupper(Str::random(6));
    }

    private function mapPeriod(AccountingPeriod $period): array
    {
        return [
            'id' => (string) $period->id,
            'name' => $period->name,
            'startDate' => $period->start_date->format('Y-m-d'),
            'endDate' => $period->end_date->format('Y-m-d'),
            'status' => $period->status,
            'closedBy' => $period->closed_by ? (string) $period->closed_by : null,
            'closedAt' => $period->closed_at?->toISOString(),
        ];
    }

    private function mapAccount(AccountingAccount $account): array
    {
        return [
            'id' => $account->code,
            'code' => $account->code,
            'name' => $account->name,
            'type' => $account->type,
            'group' => $account->account_group,
            'parentAccountId' => $account->parent?->code,
            'reportPosition' => $account->report_position,
            'normalBalance' => $account->normal_balance,
            'isActive' => (bool) $account->is_active,
        ];
    }

    private function mapJournal(GeneralJournal $journal): array
    {
        $lines = $journal->lines->map(fn (GeneralJournalLine $line) => [
            'id' => (string) $line->id,
            'accountingAccountId' => $line->account?->code ?? '',
            'description' => $line->description,
            'debit' => (float) $line->debit,
            'credit' => (float) $line->credit,
            'memberId' => $line->member_id ? (string) $line->member_id : null,
            'loanId' => $line->loan_id ? (string) $line->loan_id : null,
            'itemId' => $line->item_id ? (string) $line->item_id : null,
            'assetId' => $line->asset_id ? (string) $line->asset_id : null,
        ])->values();

        return [
            'id' => (string) $journal->id,
            'number' => $journal->number,
            'accountingPeriodId' => (string) $journal->accounting_period_id,
            'date' => $journal->date->format('Y-m-d'),
            'type' => $journal->type,
            'description' => $journal->description,
            'financeTransactionId' => $journal->finance_transaction_id ? (string) $journal->finance_transaction_id : null,
            'status' => $journal->status,
            'createdBy' => (string) $journal->created_by,
            'postedBy' => $journal->posted_by ? (string) $journal->posted_by : null,
            'postedAt' => $journal->posted_at?->toISOString(),
            'cancelledBy' => $journal->cancelled_by ? (string) $journal->cancelled_by : null,
            'cancelledAt' => $journal->cancelled_at?->toISOString(),
            'lines' => $lines,
            'totalDebit' => round($lines->sum('debit'), 2),
            'totalCredit' => round($lines->sum('credit'), 2),
        ];
    }

    private function accountTotals(string $date)
    {
        return DB::table('general_journal_lines as l')
            ->join('general_journals as j', 'j.id', '=', 'l.general_journal_id')
            ->whereNotNull('j.posted_at')
            ->whereDate('j.date', '<=', $date)
            ->groupBy('l.accounting_account_id')
            ->selectRaw('l.accounting_account_id, SUM(l.debit) as debit, SUM(l.credit) as credit')
            ->get()->keyBy('accounting_account_id')
            ->map(fn ($row) => ['debit' => (float) $row->debit, 'credit' => (float) $row->credit]);
    }

    private function periodAccountTotals(string $start, string $end, ?array $types = null)
    {
        $query = DB::table('general_journal_lines as l')
            ->join('general_journals as j', 'j.id', '=', 'l.general_journal_id')
            ->whereNotNull('j.posted_at')
            ->whereDate('j.date', '>=', $start)
            ->whereDate('j.date', '<=', $end);
        if ($types !== null) $query->whereIn('j.type', $types);
        return $query->groupBy('l.accounting_account_id')
            ->selectRaw('l.accounting_account_id, SUM(l.debit) as debit, SUM(l.credit) as credit')
            ->get()->keyBy('accounting_account_id')
            ->map(fn ($row) => ['debit' => (float) $row->debit, 'credit' => (float) $row->credit]);
    }

    private function openingAccountTotals(string $start, string $end)
    {
        return DB::table('general_journal_lines as l')
            ->join('general_journals as j', 'j.id', '=', 'l.general_journal_id')
            ->whereNotNull('j.posted_at')
            ->where('j.type', 'OPENING_BALANCE')
            ->whereDate('j.date', '>=', $start)
            ->whereDate('j.date', '<=', $end)
            ->groupBy('l.accounting_account_id')
            ->selectRaw('l.accounting_account_id, SUM(l.debit) as debit, SUM(l.credit) as credit')
            ->get()->keyBy('accounting_account_id')
            ->map(fn ($row) => ['debit' => (float) $row->debit, 'credit' => (float) $row->credit]);
    }

    private function balanceByCodeFromAnyType(string $code, $totals): float
    {
        $account = AccountingAccount::query()->where('code', $code)->first();
        if (!$account) return 0.0;
        return $this->normalBalanceAmount($account, $totals->get($account->id, ['debit' => 0, 'credit' => 0]));
    }

    private function normalBalanceAmount(AccountingAccount $account, array $amounts): float
    {
        $debit = (float) ($amounts['debit'] ?? 0);
        $credit = (float) ($amounts['credit'] ?? 0);
        return round($account->normal_balance === 'DEBIT' ? $debit - $credit : $credit - $debit, 2);
    }

    private function periodNetIncome($totals): float
    {
        $net = 0.0;
        foreach (AccountingAccount::query()->whereIn('type', ['REVENUE', 'EXPENSE'])->get() as $account) {
            $amounts = $totals->get($account->id, ['debit' => 0, 'credit' => 0]);
            $net += $account->type === 'REVENUE'
                ? (float) $amounts['credit'] - (float) $amounts['debit']
                : (float) $amounts['credit'] - (float) $amounts['debit'];
        }
        return round($net, 2);
    }

    private function accountLineQuery(int $accountId)
    {
        return DB::table('general_journal_lines as l')
            ->join('general_journals as j', 'j.id', '=', 'l.general_journal_id')
            ->where('l.accounting_account_id', $accountId)
            ->whereNotNull('j.posted_at')
            ->select([
                'l.id', 'l.debit', 'l.credit', 'l.description as line_description',
                'j.date', 'j.number', 'j.description as journal_description',
            ]);
    }
}
