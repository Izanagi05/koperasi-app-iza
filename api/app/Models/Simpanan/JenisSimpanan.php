<?php

namespace App\Models\Simpanan;

use App\Models\Simpanan\Simpanan;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class JenisSimpanan extends Model
{
    protected $table = 'jenis_simpanan';
    protected $primaryKey = 'id_jenis_simpanan';

    protected $fillable = [
        'kode',
        'nama',
        'deskripsi',
        'nominal_standar',
        'minimal_setoran',
        'wajib_dibayar',
        'bisa_ditarik',
        'status_aktif'
    ];

    protected $casts = [
        'nominal_standar' => 'decimal:2',
        'minimal_setoran' => 'decimal:2',
        'wajib_dibayar' => 'boolean',
        'bisa_ditarik' => 'boolean',
        'status_aktif' => 'boolean',
    ];

    // Relationships

    public function simpanan(): HasMany
    {
        return $this->hasMany(\App\Models\Simpanan\Simpanan::class, 'id_jenis_simpanan', 'id_jenis_simpanan');
    }
}
