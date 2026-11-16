<?php

namespace App\Models\Akuntansi;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AkunAkuntansi extends Model
{
    protected $table = 'akun_akuntansi';

    protected $fillable = [
        'kode', 'nama', 'jenis', 'kelompok_akun', 'id_induk_akun',
        'posisi_laporan', 'saldo_normal', 'aktif',
    ];

    protected $casts = [
        'aktif' => 'boolean',
    ];

    public function induk(): BelongsTo
    {
        return $this->belongsTo(self::class, 'id_induk_akun');
    }

    public function anak(): HasMany
    {
        return $this->hasMany(self::class, 'id_induk_akun');
    }

    public function detailJurnal(): HasMany
    {
        return $this->hasMany(DetailJurnalUmum::class, 'id_akun_akuntansi');
    }

    // Alias kompatibilitas
    public function parent(): BelongsTo
    {
        return $this->induk();
    }

    public function children(): HasMany
    {
        return $this->anak();
    }

    public function journalLines(): HasMany
    {
        return $this->detailJurnal();
    }

    public function getCodeAttribute(): ?string
    {
        return $this->attributes['kode'] ?? null;
    }

    public function getNameAttribute(): ?string
    {
        return $this->attributes['nama'] ?? null;
    }

    public function getTypeAttribute(): ?string
    {
        return $this->attributes['jenis'] ?? null;
    }

    public function getAccountGroupAttribute(): ?string
    {
        return $this->attributes['kelompok_akun'] ?? null;
    }

    public function getParentAccountIdAttribute(): mixed
    {
        return $this->attributes['id_induk_akun'] ?? null;
    }

    public function getReportPositionAttribute(): ?string
    {
        return $this->attributes['posisi_laporan'] ?? null;
    }

    public function getNormalBalanceAttribute(): ?string
    {
        return $this->attributes['saldo_normal'] ?? null;
    }

    public function getIsActiveAttribute(): bool
    {
        return (bool) ($this->attributes['aktif'] ?? true);
    }
}
