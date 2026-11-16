<?php

namespace App\Models\Shu;

use App\Models\Shu\KomponenSkemaShu;
use App\Models\Shu\PeriodeShu;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class SkemaShu extends Model
{
    protected $table = 'skema_shu';
    protected $primaryKey = 'id_skema_shu';

    protected $fillable = [
        'nama_skema',
        'tahun_buku',
        'versi',
        'status',
        'dibuat_oleh',
        'disetujui_oleh',
        'disetujui_pada'
    ];

    protected $casts = [
        'tahun_buku' => 'integer',
        'versi' => 'integer',
        'disetujui_pada' => 'datetime',
    ];

    protected $appends = [
        'id',
        'code',
        'name',
        'fiscalYear',
        'allocationBasis',
        'status',
    ];

    public function getIdAttribute(): string
    {
        return (string) ($this->attributes['id_skema_shu'] ?? '');
    }

    public function getCodeAttribute(): string
    {
        return 'SHU-' . ($this->attributes['tahun_buku'] ?? date('Y')) . '-V' . ($this->attributes['versi'] ?? 1);
    }

    public function getNameAttribute(): string
    {
        return (string) ($this->attributes['nama_skema'] ?? '');
    }

    public function getFiscalYearAttribute(): int
    {
        return (int) ($this->attributes['tahun_buku'] ?? date('Y'));
    }

    public function getAllocationBasisAttribute(): string
    {
        return 'SHU setelah pajak';
    }

    public function getStatusAttribute(): string
    {
        $raw = strtolower($this->attributes['status'] ?? 'draf');
        if ($raw === 'disetujui' || $raw === 'approved') return 'APPROVED';
        if ($raw === 'non-aktif' || $raw === 'inactive') return 'INACTIVE';
        return 'DRAFT';
    }

    // Relationships

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'dibuat_oleh', 'id');
    }

    public function penyetuju(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'disetujui_oleh', 'id');
    }

    public function komponen(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\KomponenSkemaShu::class, 'id_skema_shu', 'id_skema_shu');
    }

    public function periode(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\PeriodeShu::class, 'id_skema_shu', 'id_skema_shu');
    }
}
