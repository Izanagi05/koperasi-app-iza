<?php

namespace App\Models\Akuntansi;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PeriodeAkuntansi extends Model
{
    protected $table = 'periode_akuntansi';

    protected $fillable = [
        'nama', 'tanggal_mulai', 'tanggal_selesai', 'status', 'ditutup_oleh', 'ditutup_pada',
    ];

    protected $casts = [
        'tanggal_mulai' => 'date:Y-m-d',
        'tanggal_selesai' => 'date:Y-m-d',
        'ditutup_pada' => 'datetime',
    ];

    public function jurnal(): HasMany
    {
        return $this->hasMany(JurnalUmum::class, 'id_periode_akuntansi');
    }

    public function penutup(): BelongsTo
    {
        return $this->belongsTo(User::class, 'ditutup_oleh', 'id');
    }

    // Alias kompatibilitas
    public function journals(): HasMany
    {
        return $this->jurnal();
    }

    public function closer(): BelongsTo
    {
        return $this->penutup();
    }

    public function getNameAttribute(): ?string
    {
        return $this->attributes['nama'] ?? null;
    }

    public function getStartDateAttribute(): mixed
    {
        return $this->tanggal_mulai;
    }

    public function getEndDateAttribute(): mixed
    {
        return $this->tanggal_selesai;
    }

    public function getClosedByAttribute(): mixed
    {
        return $this->attributes['ditutup_oleh'] ?? null;
    }

    public function getClosedAtAttribute(): mixed
    {
        return $this->ditutup_pada;
    }
}
