<?php

namespace App\Models\Shu;

use App\Models\Shu\HasilShuPenerima;
use App\Models\Shu\KomponenSkemaShu;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DetailHasilShu extends Model
{
    protected $table = 'detail_hasil_shu';
    protected $primaryKey = 'id_detail_hasil';
    public $timestamps = false;

    protected $fillable = [
        'id_hasil_shu',
        'id_komponen',
        'nilai_basis_penerima',
        'total_basis_komponen',
        'nominal_shu'
    ];

    protected $casts = [
        'nilai_basis_penerima' => 'decimal:2',
        'total_basis_komponen' => 'decimal:2',
        'nominal_shu' => 'decimal:2',
    ];

    protected $appends = [
        'id',
        'recipientResultId',
        'schemeComponentId',
        'recipientBasisAmount',
        'collectiveBasisAmount',
        'percentageOfParent',
        'recipientShare',
        'componentAllocation',
        'shuAmount',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_detail_hasil;
    }

    public function getRecipientResultIdAttribute(): string
    {
        return (string) $this->id_hasil_shu;
    }

    public function getSchemeComponentIdAttribute(): string
    {
        return (string) $this->id_komponen;
    }

    public function getRecipientBasisAmountAttribute(): float
    {
        return (float) $this->nilai_basis_penerima;
    }

    public function getCollectiveBasisAmountAttribute(): float
    {
        return (float) $this->total_basis_komponen;
    }

    public function getPercentageOfParentAttribute(): float
    {
        if ($this->relationLoaded('komponen') && $this->komponen) {
            return (float) $this->komponen->persentase;
        }
        return 0.0;
    }

    public function getRecipientShareAttribute(): float
    {
        $total = (float) $this->total_basis_komponen;
        if ($total <= 0) {
            return 0.0;
        }
        return round(((float) $this->nilai_basis_penerima / $total) * 100.0, 4);
    }

    public function getComponentAllocationAttribute(): float
    {
        $share = $this->getRecipientShareAttribute();
        if ($share > 0) {
            return round(((float) $this->nominal_shu) / ($share / 100.0), 2);
        }
        return (float) $this->nominal_shu;
    }

    public function getShuAmountAttribute(): float
    {
        return (float) $this->nominal_shu;
    }

    // Relationships

    public function hasilShu(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\HasilShuPenerima::class, 'id_hasil_shu', 'id_hasil_shu');
    }

    public function komponen(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\KomponenSkemaShu::class, 'id_komponen', 'id_komponen');
    }
}
