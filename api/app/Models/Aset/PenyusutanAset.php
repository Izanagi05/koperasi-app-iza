<?php

namespace App\Models\Aset;

use App\Models\Aset\InventarisAset;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PenyusutanAset extends Model
{
    protected $table = 'penyusutan_aset';
    protected $primaryKey = 'id_penyusutan_aset';

    protected $fillable = [
        'id_aset',
        'tahun_buku',
        'beban_penyusutan',
        'akumulasi_akhir',
        'nilai_buku_akhir'
    ];

    protected $casts = [
        'tahun_buku' => 'integer',
        'beban_penyusutan' => 'decimal:2',
        'akumulasi_akhir' => 'decimal:2',
        'nilai_buku_akhir' => 'decimal:2',
    ];

    protected $appends = [
        'id',
        'id_penyusutan',
        'assetId',
        'id_inventaris_aset',
        'accountingPeriodId',
        'calculationDate',
        'acquisitionCostSnapshot',
        'openingAccumulatedDepreciation',
        'periodDepreciation',
        'closingAccumulatedDepreciation',
        'closingBookValue',
        'status',
        'journalId',
        'calculatedBy',
    ];

    protected static ?array $periodMapByYear = null;
    protected static ?array $depreciationJournalMapByYear = null;

    protected static function ensurePeriodMap(): void
    {
        if (self::$periodMapByYear !== null) {
            return;
        }
        self::$periodMapByYear = [];
        self::$depreciationJournalMapByYear = [];
        try {
            $periods = \Illuminate\Support\Facades\DB::table('periode_akuntansi')->get(['id', 'tanggal_mulai', 'kode']);
            foreach ($periods as $p) {
                $yr = (int) substr((string) $p->tanggal_mulai, 0, 4);
                if ($yr > 0) {
                    self::$periodMapByYear[$yr] = (string) $p->id;
                }
            }
            $journals = \Illuminate\Support\Facades\DB::table('jurnal_umum')
                ->where('jenis', 'DEPRECIATION')
                ->get(['id', 'tanggal']);
            foreach ($journals as $j) {
                $yr = (int) substr((string) $j->tanggal, 0, 4);
                if ($yr > 0) {
                    self::$depreciationJournalMapByYear[$yr] = (string) $j->id;
                }
            }
        } catch (\Throwable $e) {
        }
    }

    public function getIdAttribute(): string
    {
        return (string) $this->id_penyusutan_aset;
    }

    public function getIdPenyusutanAttribute(): int
    {
        return (int) $this->id_penyusutan_aset;
    }

    public function getAssetIdAttribute(): string
    {
        return (string) $this->id_aset;
    }

    public function getIdInventarisAsetAttribute(): int
    {
        return (int) $this->id_aset;
    }

    public function getAccountingPeriodIdAttribute(): string
    {
        self::ensurePeriodMap();
        $yr = (int) $this->tahun_buku;
        return self::$periodMapByYear[$yr] ?? (string) $yr;
    }

    public function getCalculationDateAttribute(): string
    {
        return ((int) $this->tahun_buku) . '-12-31';
    }

    public function getAcquisitionCostSnapshotAttribute(): float
    {
        if ($this->relationLoaded('aset') && $this->aset) {
            return (float) $this->aset->nilai_perolehan;
        }
        return round((float) $this->akumulasi_akhir + (float) $this->nilai_buku_akhir, 2);
    }

    public function getOpeningAccumulatedDepreciationAttribute(): float
    {
        return max(0.0, round((float) $this->akumulasi_akhir - (float) $this->beban_penyusutan, 2));
    }

    public function getPeriodDepreciationAttribute(): float
    {
        return (float) $this->beban_penyusutan;
    }

    public function getClosingAccumulatedDepreciationAttribute(): float
    {
        return (float) $this->akumulasi_akhir;
    }

    public function getClosingBookValueAttribute(): float
    {
        return (float) $this->nilai_buku_akhir;
    }

    public function getStatusAttribute(): string
    {
        return 'POSTED';
    }

    public function getJournalIdAttribute(): ?string
    {
        self::ensurePeriodMap();
        $yr = (int) $this->tahun_buku;
        return self::$depreciationJournalMapByYear[$yr] ?? null;
    }

    public function getCalculatedByAttribute(): string
    {
        return 'Sistem Otomatis';
    }

    // Relationships

    public function aset(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Aset\InventarisAset::class, 'id_aset', 'id_aset');
    }
}
