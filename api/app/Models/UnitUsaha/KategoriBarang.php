<?php

namespace App\Models\UnitUsaha;

use App\Models\UnitUsaha\Barang;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class KategoriBarang extends Model
{
    protected $table = 'kategori_barang';
    protected $primaryKey = 'id_kategori_barang';
    public $timestamps = false;

    protected $fillable = [
        'nama'
    ];

    protected $appends = [
        'id',
        'code',
        'name',
        'description',
        'isActive',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_kategori_barang;
    }

    public function getCodeAttribute(): string
    {
        return 'KAT-' . str_pad((string) $this->id_kategori_barang, 2, '0', STR_PAD_LEFT);
    }

    public function getNameAttribute(): string
    {
        return (string) $this->nama;
    }

    public function getDescriptionAttribute(): string
    {
        return 'Kategori barang ' . $this->nama;
    }

    public function getIsActiveAttribute(): bool
    {
        return true;
    }

    // Relationships

    public function barang(): HasMany
    {
        return $this->hasMany(\App\Models\UnitUsaha\Barang::class, 'id_kategori_barang', 'id_kategori_barang');
    }
}
