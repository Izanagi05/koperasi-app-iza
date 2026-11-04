<?php

namespace App\Models\UnitUsaha;

use App\Models\UnitUsaha\DetailPembelianBarang;
use App\Models\UnitUsaha\DetailPenjualanBarang;
use App\Models\UnitUsaha\KategoriBarang;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Barang extends Model
{
    protected $table = 'barang';
    protected $primaryKey = 'id_barang';

    protected $fillable = [
        'kode_barang',
        'nama_barang',
        'id_kategori_barang',
        'satuan',
        'harga_jual_standar',
        'stok_saat_ini',
        'aktif'
    ];

    protected $casts = [
        'harga_jual_standar' => 'decimal:2',
        'stok_saat_ini' => 'decimal:3',
        'aktif' => 'boolean',
    ];

    // Relationships

    public function kategori(): BelongsTo
    {
        return $this->belongsTo(\App\Models\UnitUsaha\KategoriBarang::class, 'id_kategori_barang', 'id_kategori_barang');
    }

    public function detailPembelian(): HasMany
    {
        return $this->hasMany(\App\Models\UnitUsaha\DetailPembelianBarang::class, 'id_barang', 'id_barang');
    }

    public function detailPenjualan(): HasMany
    {
        return $this->hasMany(\App\Models\UnitUsaha\DetailPenjualanBarang::class, 'id_barang', 'id_barang');
    }
}
