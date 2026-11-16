<?php

namespace App\Models\Shu;

use App\Models\Shu\HasilAlokasiShu;
use App\Models\Shu\HasilShuPenerima;
use App\Models\Shu\SkemaShu;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PeriodeShu extends Model
{
    protected $table = 'periode_shu';
    protected $primaryKey = 'id_periode_shu';

    protected $fillable = [
        'tahun_buku',
        'tanggal_mulai',
        'tanggal_selesai',
        'id_skema_shu',
        'total_pendapatan',
        'total_beban',
        'shu_sebelum_pajak',
        'pajak_penghasilan',
        'shu_setelah_pajak',
        'status',
        'tanggal_rapat',
        'nomor_keputusan',
        'dihitung_oleh',
        'disetujui_oleh',
        'disetujui_pada'
    ];

    protected $casts = [
        'tahun_buku' => 'integer',
        'tanggal_mulai' => 'date',
        'tanggal_selesai' => 'date',
        'total_pendapatan' => 'decimal:2',
        'total_beban' => 'decimal:2',
        'shu_sebelum_pajak' => 'decimal:2',
        'pajak_penghasilan' => 'decimal:2',
        'shu_setelah_pajak' => 'decimal:2',
        'tanggal_rapat' => 'date',
        'disetujui_pada' => 'datetime',
    ];

    protected $appends = [
        'id',
        'fiscalYear',
        'startDate',
        'endDate',
        'accountingPeriodId',
        'meetingDecisionNumber',
        'decisionDate',
    ];

    protected static ?array $periodMapByYear = null;

    protected static function ensurePeriodMap(): void
    {
        if (self::$periodMapByYear !== null) {
            return;
        }
        self::$periodMapByYear = [];
        try {
            $rows = \Illuminate\Support\Facades\DB::table('periode_akuntansi')->get(['id', 'tanggal_mulai']);
            foreach ($rows as $r) {
                $yr = (int) substr((string) $r->tanggal_mulai, 0, 4);
                if ($yr > 0) {
                    self::$periodMapByYear[$yr] = (string) $r->id;
                }
            }
        } catch (\Throwable $e) {
        }
    }

    public function getIdAttribute(): string
    {
        return (string) ($this->attributes['id_periode_shu'] ?? '');
    }

    public function getFiscalYearAttribute(): int
    {
        return (int) ($this->attributes['tahun_buku'] ?? 0);
    }

    public function getStartDateAttribute(): ?string
    {
        return $this->tanggal_mulai ? $this->tanggal_mulai->format('Y-m-d') : (isset($this->attributes['tanggal_mulai']) ? substr((string) $this->attributes['tanggal_mulai'], 0, 10) : null);
    }

    public function getEndDateAttribute(): ?string
    {
        return $this->tanggal_selesai ? $this->tanggal_selesai->format('Y-m-d') : (isset($this->attributes['tanggal_selesai']) ? substr((string) $this->attributes['tanggal_selesai'], 0, 10) : null);
    }

    public function getAccountingPeriodIdAttribute(): string
    {
        self::ensurePeriodMap();
        $yr = (int) ($this->attributes['tahun_buku'] ?? 0);
        return self::$periodMapByYear[$yr] ?? (string) ($this->attributes['id_periode_shu'] ?? '');
    }

    public function getMeetingDecisionNumberAttribute(): ?string
    {
        return $this->attributes['nomor_keputusan'] ?? null;
    }

    public function getDecisionDateAttribute(): ?string
    {
        return $this->tanggal_rapat ? $this->tanggal_rapat->format('Y-m-d') : (isset($this->attributes['tanggal_rapat']) ? substr((string) $this->attributes['tanggal_rapat'], 0, 10) : null);
    }

    public function getStatusAttribute($value): string
    {
        $raw = strtolower(trim((string) $value));
        return match ($raw) {
            'terbuka', 'open', 'draft' => 'OPEN',
            'dihitung', 'calculating' => 'CALCULATING',
            'diperiksa', 'reviewed', 'pending_approval' => 'PENDING_APPROVAL',
            'disetujui', 'approved' => 'APPROVED',
            'ditutup', 'closed', 'selesai' => 'CLOSED',
            default => 'OPEN',
        };
    }

    public function toCalculationArray(): array
    {
        $rawStatus = strtolower(trim((string) $this->getRawOriginal('status')));
        $calcStatus = match ($rawStatus) {
            'diperiksa', 'reviewed', 'pending_approval' => 'REVIEWED',
            'disetujui', 'approved', 'ditutup', 'closed', 'selesai' => 'APPROVED',
            'dibatalkan', 'cancelled' => 'CANCELLED',
            default => 'DRAFT',
        };

        $basis = (float) ($this->attributes['shu_setelah_pajak'] ?? 0);
        $totalAllocated = $this->relationLoaded('hasilAlokasi')
            ? (float) $this->hasilAlokasi->filter(fn ($a) => $a->komponen ? $a->komponen->id_komponen_induk === null : true)->sum('nominal_alokasi')
            : $basis;
        if ($totalAllocated <= 0 && $basis > 0) {
            $totalAllocated = $basis;
        }

        return [
            'id' => (string) $this->id_periode_shu,
            'shuPeriodId' => (string) $this->id_periode_shu,
            'schemeId' => (string) ($this->id_skema_shu ?? '1'),
            'version' => 1,
            'operatingSurplusBeforeTax' => (float) ($this->attributes['shu_sebelum_pajak'] ?? 0),
            'taxesAndAdjustments' => (float) ($this->attributes['pajak_penghasilan'] ?? 0),
            'distributionBasis' => $basis,
            'totalAllocated' => round($totalAllocated, 2),
            'allocationDifference' => round($basis - $totalAllocated, 2),
            'status' => $calcStatus,
            'calculatedBy' => (string) ($this->dihitung_oleh ?? '1'),
            'reviewedBy' => in_array($calcStatus, ['REVIEWED', 'APPROVED'], true) ? (string) ($this->dihitung_oleh ?? '1') : null,
            'approvedBy' => $calcStatus === 'APPROVED' ? (string) ($this->disetujui_oleh ?? '4') : null,
            'approvedAt' => $this->disetujui_pada ? $this->disetujui_pada->toDateTimeString() : null,
            'notes' => $this->nomor_keputusan ? 'RAT: ' . $this->nomor_keputusan : 'Perhitungan SHU Tahun Buku ' . $this->tahun_buku,
        ];
    }

    // Relationships

    public function skema(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\SkemaShu::class, 'id_skema_shu', 'id_skema_shu');
    }

    public function penghitung(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'dihitung_oleh', 'id');
    }

    public function penyetuju(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'disetujui_oleh', 'id');
    }

    public function hasilAlokasi(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\HasilAlokasiShu::class, 'id_periode_shu', 'id_periode_shu');
    }

    public function penerima(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\HasilShuPenerima::class, 'id_periode_shu', 'id_periode_shu');
    }
}
