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
