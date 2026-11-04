<?php

namespace App\Models\Shu;

use App\Models\Shu\KomponenSkemaShu;
use App\Models\Shu\PeriodeShu;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class HasilAlokasiShu extends Model
{
    protected $table = 'hasil_alokasi_shu';
    protected $primaryKey = 'id_hasil_alokasi';
    public $timestamps = false;

    protected $fillable = [
        'id_periode_shu',
        'id_komponen',
        'persentase_snapshot',
        'dasar_alokasi',
        'nominal_alokasi'
    ];

    protected $casts = [
        'persentase_snapshot' => 'decimal:2',
        'dasar_alokasi' => 'decimal:2',
        'nominal_alokasi' => 'decimal:2',
    ];

    // Relationships

    public function periode(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\PeriodeShu::class, 'id_periode_shu', 'id_periode_shu');
    }

    public function komponen(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\KomponenSkemaShu::class, 'id_komponen', 'id_komponen');
    }
}
