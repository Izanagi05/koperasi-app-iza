<?php

namespace App\Models\Sistem;

use App\Models\Sistem\HakAkses;
use App\Models\Sistem\Peran;
use Illuminate\Database\Eloquent\Pivot;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PeranHakAkses extends Pivot
{
    protected $table = 'peran_hak_akses';
    public $incrementing = false;
    public $timestamps = false;
    protected $keyType = 'int';

    protected $fillable = [
        'id_peran',
        'id_hak_akses'
    ];

    // Relationships

    public function peran(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Sistem\Peran::class, 'id_peran', 'id_peran');
    }

    public function hakAkses(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Sistem\HakAkses::class, 'id_hak_akses', 'id_hak_akses');
    }
}
