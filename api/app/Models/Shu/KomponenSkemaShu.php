<?php

namespace App\Models\Shu;

use App\Models\Shu\DetailHasilShu;
use App\Models\Shu\HasilAlokasiShu;
use App\Models\Shu\KomponenSkemaShu;
use App\Models\Shu\SkemaShu;
use App\Models\Sistem\Peran;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class KomponenSkemaShu extends Model
{
    protected $table = 'komponen_skema_shu';
    protected $primaryKey = 'id_komponen';
    public $timestamps = false;

    protected $fillable = [
        'id_skema_shu',
        'id_komponen_induk',
        'kode_komponen',
        'nama_komponen',
        'persentase',
        'dasar_perhitungan',
        'jenis_penerima',
        'id_peran',
        'urutan'
    ];

    protected $casts = [
        'persentase' => 'decimal:2',
        'urutan' => 'integer',
    ];

    protected $appends = [
        'id',
        'schemeId',
        'parentComponentId',
        'code',
        'name',
        'percentage',
        'displayOrder',
        'isActive',
        'recipientType',
        'percentageBasis',
        'distributionMethod',
        'calculationBasisCode',
        'hierarchyLevel',
    ];

    public function getIdAttribute(): string
    {
        return (string) ($this->attributes['id_komponen'] ?? '');
    }

    public function getSchemeIdAttribute(): string
    {
        return (string) ($this->attributes['id_skema_shu'] ?? '');
    }

    public function getParentComponentIdAttribute(): ?string
    {
        return !empty($this->attributes['id_komponen_induk']) ? (string) $this->attributes['id_komponen_induk'] : null;
    }

    public function getCodeAttribute(): string
    {
        return (string) ($this->attributes['kode_komponen'] ?? '');
    }

    public function getNameAttribute(): string
    {
        return (string) ($this->attributes['nama_komponen'] ?? '');
    }

    public function getPercentageAttribute(): float
    {
        return (float) ($this->attributes['persentase'] ?? 0);
    }

    public function getDisplayOrderAttribute(): int
    {
        return (int) ($this->attributes['urutan'] ?? 1);
    }

    public function getIsActiveAttribute(): bool
    {
        return true;
    }

    public function getRecipientTypeAttribute(): string
    {
        $val = strtolower($this->attributes['jenis_penerima'] ?? '');
        $map = [
            'anggota' => 'MEMBER',
            'pengurus' => 'MANAGEMENT',
            'pengawas' => 'SUPERVISOR',
            'karyawan' => 'EMPLOYEE',
            'dana' => 'FUND',
            'pengurus_pengawas' => 'GROUP',
        ];
        return $map[$val] ?? strtoupper($val);
    }

    public function getPercentageBasisAttribute(): string
    {
        return !empty($this->attributes['id_komponen_induk']) ? 'PARENT_ALLOCATION' : 'TOTAL_SHU';
    }

    public function getDistributionMethodAttribute(): string
    {
        $dasar = strtoupper($this->attributes['dasar_perhitungan'] ?? '');
        if (str_contains($dasar, 'SIMPANAN')) return 'SAVINGS';
        if (str_contains($dasar, 'PINJAMAN') || str_contains($dasar, 'JASA')) return 'LOAN_SERVICE';
        if (str_contains($dasar, 'PEMBELIAN') || str_contains($dasar, 'BELI')) return 'PURCHASES';
        return 'FIXED';
    }

    public function getCalculationBasisCodeAttribute(): string
    {
        return (string) ($this->attributes['dasar_perhitungan'] ?? 'TOTAL_SHU');
    }

    public function getHierarchyLevelAttribute(): int
    {
        return !empty($this->attributes['id_komponen_induk']) ? 2 : 1;
    }

    // Relationships

    public function skema(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\SkemaShu::class, 'id_skema_shu', 'id_skema_shu');
    }

    public function induk(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\KomponenSkemaShu::class, 'id_komponen_induk', 'id_komponen');
    }

    public function anak(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\KomponenSkemaShu::class, 'id_komponen_induk', 'id_komponen');
    }

    public function peran(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Sistem\Peran::class, 'id_peran', 'id_peran');
    }

    public function hasilAlokasi(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\HasilAlokasiShu::class, 'id_komponen', 'id_komponen');
    }

    public function detailHasil(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\DetailHasilShu::class, 'id_komponen', 'id_komponen');
    }
}
