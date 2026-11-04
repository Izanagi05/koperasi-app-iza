<?php

namespace App\Models\Pinjaman;

use App\Models\Pinjaman\AngsuranPinjaman;
use App\Models\Pinjaman\Pinjaman;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PeriodePinjaman extends Model
{
    protected $table = 'periode_pinjaman';
    protected $primaryKey = 'id_periode_pinjaman';

    protected $fillable = [
        'id_pinjaman',
        'nomor_periode',
        'tanggal_mulai',
        'tanggal_selesai',
        'saldo_awal',
        'biaya_administrasi',
        'status_biaya',
        'saldo_akhir',
        'status'
    ];

    protected $casts = [
        'nomor_periode' => 'integer',
        'tanggal_mulai' => 'date',
        'tanggal_selesai' => 'date',
        'saldo_awal' => 'decimal:2',
        'biaya_administrasi' => 'decimal:2',
        'saldo_akhir' => 'decimal:2',
    ];

    // Relationships

    public function pinjaman(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\Pinjaman::class, 'id_pinjaman', 'id_pinjaman');
    }

    public function angsuran(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\AngsuranPinjaman::class, 'id_periode_pinjaman', 'id_periode_pinjaman');
    }
}
