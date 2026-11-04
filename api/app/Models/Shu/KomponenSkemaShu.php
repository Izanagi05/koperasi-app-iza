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
