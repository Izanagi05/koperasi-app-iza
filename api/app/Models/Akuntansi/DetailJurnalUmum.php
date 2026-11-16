<?php

namespace App\Models\Akuntansi;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DetailJurnalUmum extends Model
{
    protected $table = 'detail_jurnal_umum';

    protected $fillable = [
        'id_jurnal_umum', 'id_akun_akuntansi', 'keterangan',
        'debit', 'kredit', 'id_anggota', 'id_pinjaman', 'id_barang', 'id_aset',
    ];

    protected $casts = [
        'debit' => 'decimal:2',
        'kredit' => 'decimal:2',
    ];

    public function jurnal(): BelongsTo
    {
        return $this->belongsTo(JurnalUmum::class, 'id_jurnal_umum');
    }

    public function akun(): BelongsTo
    {
        return $this->belongsTo(AkunAkuntansi::class, 'id_akun_akuntansi');
    }

    // Alias kompatibilitas
    public function journal(): BelongsTo
    {
        return $this->jurnal();
    }

    public function account(): BelongsTo
    {
        return $this->akun();
    }

    public function getGeneralJournalIdAttribute(): mixed
    {
        return $this->attributes['id_jurnal_umum'] ?? null;
    }

    public function getAccountingAccountIdAttribute(): mixed
    {
        return $this->attributes['id_akun_akuntansi'] ?? null;
    }

    public function getDescriptionAttribute(): ?string
    {
        return $this->attributes['keterangan'] ?? null;
    }

    public function getCreditAttribute(): mixed
    {
        return $this->attributes['kredit'] ?? 0;
    }

    public function getMemberIdAttribute(): mixed
    {
        return $this->attributes['id_anggota'] ?? null;
    }

    public function getLoanIdAttribute(): mixed
    {
        return $this->attributes['id_pinjaman'] ?? null;
    }

    public function getItemIdAttribute(): mixed
    {
        return $this->attributes['id_barang'] ?? null;
    }

    public function getAssetIdAttribute(): mixed
    {
        return $this->attributes['id_aset'] ?? null;
    }
}
