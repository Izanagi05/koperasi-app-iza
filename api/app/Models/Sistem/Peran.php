<?php

namespace App\Models\Sistem;

use App\Models\Sistem\HakAkses;
use App\Models\Sistem\LogAudit;
use App\Models\Sistem\PeranHakAkses;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Peran extends Model
{
    protected $table = 'peran';
    protected $primaryKey = 'id_peran';

    protected $fillable = [
        'nama',
        'deskripsi'
    ];

    /**
     * Cari id_peran berdasarkan nama peran secara dinamis (tanpa hard-code ID).
     */
    public static function idByName(string $nama, int $fallback = 2): int
    {
        $id = static::query()->whereRaw('LOWER(nama) = ?', [strtolower(trim($nama))])->value('id_peran');
        return $id ? (int) $id : $fallback;
    }

    // Relationships

    public function hakAkses(): BelongsToMany
    {
        return $this->belongsToMany(\App\Models\Sistem\HakAkses::class, 'peran_hak_akses', 'id_peran', 'id_hak_akses');
    }

    public function hakAksesPivot(): HasMany
    {
        return $this->hasMany(\App\Models\Sistem\PeranHakAkses::class, 'id_peran', 'id_peran');
    }

    public function logAudit(): HasMany
    {
        return $this->hasMany(\App\Models\Sistem\LogAudit::class, 'id_peran', 'id_peran');
    }
}
