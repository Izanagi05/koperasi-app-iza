<?php

namespace App\Models\Sistem;

use App\Models\Sistem\Peran;
use App\Models\Sistem\PeranHakAkses;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class HakAkses extends Model
{
    protected $table = 'hak_akses';
    protected $primaryKey = 'id_hak_akses';

    protected $fillable = [
        'kode',
        'nama',
        'modul',
        'aksi'
    ];

    // Relationships

    public function peran(): BelongsToMany
    {
        return $this->belongsToMany(\App\Models\Sistem\Peran::class, 'peran_hak_akses', 'id_hak_akses', 'id_peran');
    }

    public function peranPivot(): HasMany
    {
        return $this->hasMany(\App\Models\Sistem\PeranHakAkses::class, 'id_hak_akses', 'id_hak_akses');
    }
}
