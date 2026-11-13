<?php

namespace App\Models\Akuntansi;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GeneralJournalLine extends Model
{
    protected $table = 'general_journal_lines';

    protected $fillable = [
        'general_journal_id', 'accounting_account_id', 'description',
        'debit', 'credit', 'member_id', 'loan_id', 'item_id', 'asset_id',
    ];

    protected $casts = [
        'debit' => 'decimal:2',
        'credit' => 'decimal:2',
    ];

    public function journal(): BelongsTo
    {
        return $this->belongsTo(GeneralJournal::class, 'general_journal_id');
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(AccountingAccount::class, 'accounting_account_id');
    }
}
