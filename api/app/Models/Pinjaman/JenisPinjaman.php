<?php

namespace App\Models\Pinjaman;

use App\Models\Pinjaman\Pinjaman;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class JenisPinjaman extends Model
{
    protected $table = 'jenis_pinjaman';
    protected $primaryKey = 'id_jenis_pinjaman';
    public $timestamps = false;

    protected $fillable = [
        'nama',
        'minimal_pinjaman',
        'maksimal_pinjaman',
        'biaya_administrasi',
        'periode_biaya_bulan',
        'minimal_tenor',
        'maksimal_tenor',
        'persentase_jasa',
        'denda_keterlambatan',
        'status'
    ];

    protected $casts = [
        'minimal_pinjaman' => 'decimal:2',
        'maksimal_pinjaman' => 'decimal:2',
        'biaya_administrasi' => 'decimal:2',
        'periode_biaya_bulan' => 'integer',
        'minimal_tenor' => 'integer',
        'maksimal_tenor' => 'integer',
        'persentase_jasa' => 'decimal:2',
        'denda_keterlambatan' => 'decimal:2',
    ];

    // Relationships

    public function pinjaman(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\Pinjaman::class, 'id_jenis_pinjaman', 'id_jenis_pinjaman');
    }
}
