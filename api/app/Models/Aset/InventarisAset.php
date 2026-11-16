<?php

namespace App\Models\Aset;

use App\Models\Aset\PenyusutanAset;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class InventarisAset extends Model
{
    protected $table = 'inventaris_aset';
    protected $primaryKey = 'id_aset';

    protected $fillable = [
        'kode_aset',
        'nama_aset',
        'tanggal_perolehan',
        'jumlah_unit',
        'harga_satuan',
        'nilai_perolehan',
        'umur_manfaat_tahun',
        'akumulasi_penyusutan_awal',
        'status'
    ];

    protected $casts = [
        'tanggal_perolehan' => 'date',
        'jumlah_unit' => 'integer',
        'harga_satuan' => 'decimal:2',
        'nilai_perolehan' => 'decimal:2',
        'umur_manfaat_tahun' => 'integer',
        'akumulasi_penyusutan_awal' => 'decimal:2',
    ];

    protected $appends = [
        'id',
        'id_inventaris_aset',
        'code',
        'name',
        'purchaseDate',
        'tanggal_pembelian',
        'quantity',
        'jumlah',
        'unitPrice',
        'acquisitionCost',
        'residualValue',
        'nilai_residu',
        'usefulLifeMonths',
        'masa_manfaat_bulan',
        'depreciationMethod',
        'metode_penyusutan',
        'assetAccountId',
        'accumulatedDepreciationAccountId',
        'depreciationExpenseAccountId',
        'depreciationStartDate',
        'openingAccumulatedDepreciation',
        'location',
        'lokasi',
        'responsiblePerson',
        'penanggung_jawab',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_aset;
    }

    public function getIdInventarisAsetAttribute(): int
    {
        return (int) $this->id_aset;
    }

    public function getCodeAttribute(): string
    {
        return (string) $this->kode_aset;
    }

    public function getNameAttribute(): string
    {
        return (string) $this->nama_aset;
    }

    public function getPurchaseDateAttribute(): string
    {
        return $this->tanggal_perolehan ? $this->tanggal_perolehan->format('Y-m-d') : '';
    }

    public function getTanggalPembelianAttribute(): string
    {
        return $this->getPurchaseDateAttribute();
    }

    public function getQuantityAttribute(): int
    {
        return (int) $this->jumlah_unit;
    }

    public function getJumlahAttribute(): int
    {
        return (int) $this->jumlah_unit;
    }

    public function getUnitPriceAttribute(): float
    {
        return (float) $this->harga_satuan;
    }

    public function getAcquisitionCostAttribute(): float
    {
        return (float) $this->nilai_perolehan;
    }

    public function getResidualValueAttribute(): float
    {
        return 0.0;
    }

    public function getNilaiResiduAttribute(): float
    {
        return 0.0;
    }

    public function getUsefulLifeMonthsAttribute(): int
    {
        return max(12, ((int) $this->umur_manfaat_tahun) * 12);
    }

    public function getMasaManfaatBulanAttribute(): int
    {
        return $this->getUsefulLifeMonthsAttribute();
    }

    public function getDepreciationMethodAttribute(): string
    {
        return 'STRAIGHT_LINE';
    }

    public function getMetodePenyusutanAttribute(): string
    {
        return 'GARIS_LURUS';
    }

    public function getAssetAccountIdAttribute(): string
    {
        return '1401';
    }

    public function getAccumulatedDepreciationAccountIdAttribute(): string
    {
        return '1402';
    }

    public function getDepreciationExpenseAccountIdAttribute(): string
    {
        return '6108';
    }

    public function getDepreciationStartDateAttribute(): string
    {
        return $this->getPurchaseDateAttribute();
    }

    public function getStatusAttribute($value): string
    {
        $raw = strtolower(trim((string) $value));
        return match ($raw) {
            'aktif', 'active' => 'ACTIVE',
            'dijual', 'sold' => 'SOLD',
            'rusak', 'damaged' => 'DAMAGED',
            'dihapusbukukan', 'written_off' => 'WRITTEN_OFF',
            default => strtoupper($raw ?: 'ACTIVE'),
        };
    }

    public function getOpeningAccumulatedDepreciationAttribute(): float
    {
        return (float) $this->akumulasi_penyusutan_awal;
    }

    public function getLocationAttribute(): string
    {
        return 'Kantor Koperasi';
    }

    public function getLokasiAttribute(): string
    {
        return 'Kantor Koperasi';
    }

    public function getResponsiblePersonAttribute(): string
    {
        return 'Pengurus Inventaris';
    }

    public function getPenanggungJawabAttribute(): string
    {
        return 'Pengurus Inventaris';
    }

    // Relationships

    public function penyusutan(): HasMany
    {
        return $this->hasMany(\App\Models\Aset\PenyusutanAset::class, 'id_aset', 'id_aset');
    }
}
