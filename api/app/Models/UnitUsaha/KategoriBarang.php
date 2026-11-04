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

    // Relationships

    public function barang(): HasMany
    {
        return $this->hasMany(\App\Models\UnitUsaha\Barang::class, 'id_kategori_barang', 'id_kategori_barang');
    }
}
