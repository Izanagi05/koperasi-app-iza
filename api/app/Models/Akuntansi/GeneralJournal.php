<?php

namespace App\Models\Akuntansi;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GeneralJournal extends Model
{
    protected $table = 'general_journals';

    protected $fillable = [
        'number', 'accounting_period_id', 'date', 'type', 'description',
        'finance_transaction_id', 'status', 'created_by', 'posted_by', 'cancelled_by',
        'posted_at', 'cancelled_at', 'cancellation_reason', 'reversal_of_id',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
        'posted_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    public function period(): BelongsTo
    {
        return $this->belongsTo(AccountingPeriod::class, 'accounting_period_id');
    }

    public function lines(): HasMany
    {
        return $this->hasMany(GeneralJournalLine::class, 'general_journal_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by', 'id');
    }

    public function poster(): BelongsTo
    {
        return $this->belongsTo(User::class, 'posted_by', 'id');
    }

    public function reversalOf(): BelongsTo
    {
        return $this->belongsTo(self::class, 'reversal_of_id');
    }
}
