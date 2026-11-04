<?php

namespace App\Models\Simpanan;

use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Simpanan\TransaksiSimpanan;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Simpanan extends Model
{
    protected $table = 'simpanan';
    protected $primaryKey = 'id_simpanan';

    protected $fillable = [
        'id_anggota',
        'id_jenis_simpanan',
        'nomor_rekening_simpanan',
        'target_simpanan',
        'tanggal_dibuka',
        'status'
    ];

    protected $casts = [
        'target_simpanan' => 'decimal:2',
        'tanggal_dibuka' => 'date',
    ];

    // Relationships

    public function anggota(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keanggotaan\Anggota::class, 'id_anggota', 'id_anggota');
    }

    public function jenisSimpanan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Simpanan\JenisSimpanan::class, 'id_jenis_simpanan', 'id_jenis_simpanan');
    }

    public function transaksi(): HasMany
    {
        return $this->hasMany(\App\Models\Simpanan\TransaksiSimpanan::class, 'id_simpanan', 'id_simpanan');
    }
}
