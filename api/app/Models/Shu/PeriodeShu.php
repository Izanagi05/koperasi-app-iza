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
