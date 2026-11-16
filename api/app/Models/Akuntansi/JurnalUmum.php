<?php

namespace App\Models\Akuntansi;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JurnalUmum extends Model
{
    protected $table = 'jurnal_umum';

    protected $fillable = [
        'nomor', 'id_periode_akuntansi', 'tanggal', 'jenis', 'keterangan',
        'id_transaksi_keuangan', 'status', 'dibuat_oleh', 'diposting_oleh', 'dibatalkan_oleh',
        'diposting_pada', 'dibatalkan_pada', 'alasan_pembatalan', 'id_pembalik_dari',
    ];

    protected $casts = [
        'tanggal' => 'date:Y-m-d',
        'diposting_pada' => 'datetime',
        'dibatalkan_pada' => 'datetime',
    ];

    public function periode(): BelongsTo
    {
        return $this->belongsTo(PeriodeAkuntansi::class, 'id_periode_akuntansi');
    }

    public function detail(): HasMany
    {
        return $this->hasMany(DetailJurnalUmum::class, 'id_jurnal_umum');
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibuat_oleh', 'id');
    }

    public function pemosting(): BelongsTo
    {
        return $this->belongsTo(User::class, 'diposting_oleh', 'id');
    }

    public function pembatal(): BelongsTo
    {
        return $this->belongsTo(User::class, 'dibatalkan_oleh', 'id');
    }

    public function pembalikDari(): BelongsTo
    {
        return $this->belongsTo(self::class, 'id_pembalik_dari');
    }

    // Alias kompatibilitas
    public function period(): BelongsTo
    {
        return $this->periode();
    }

    public function lines(): HasMany
    {
        return $this->detail();
    }

    public function creator(): BelongsTo
    {
        return $this->pembuat();
    }

    public function poster(): BelongsTo
    {
        return $this->pemosting();
    }

    public function reversalOf(): BelongsTo
    {
        return $this->pembalikDari();
    }

    public function getNumberAttribute(): ?string
    {
        return $this->attributes['nomor'] ?? null;
    }

    public function getAccountingPeriodIdAttribute(): mixed
    {
        return $this->attributes['id_periode_akuntansi'] ?? null;
    }

    public function getDateAttribute(): mixed
    {
        return $this->tanggal;
    }

    public function getTypeAttribute(): ?string
    {
        return $this->attributes['jenis'] ?? null;
    }

    public function getDescriptionAttribute(): ?string
    {
        return $this->attributes['keterangan'] ?? null;
    }

    public function getFinanceTransactionIdAttribute(): mixed
    {
        return $this->attributes['id_transaksi_keuangan'] ?? null;
    }

    public function getCreatedByAttribute(): mixed
    {
        return $this->attributes['dibuat_oleh'] ?? null;
    }

    public function getPostedByAttribute(): mixed
    {
        return $this->attributes['diposting_oleh'] ?? null;
    }

    public function getCancelledByAttribute(): mixed
    {
        return $this->attributes['dibatalkan_oleh'] ?? null;
    }

    public function getPostedAtAttribute(): mixed
    {
        return $this->diposting_pada;
    }

    public function getCancelledAtAttribute(): mixed
    {
        return $this->dibatalkan_pada;
    }

    public function getCancellationReasonAttribute(): ?string
    {
        return $this->attributes['alasan_pembatalan'] ?? null;
    }

    public function getReversalOfIdAttribute(): mixed
    {
        return $this->attributes['id_pembalik_dari'] ?? null;
    }
}
