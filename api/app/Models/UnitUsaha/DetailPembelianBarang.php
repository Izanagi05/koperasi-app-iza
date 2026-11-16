<?php

namespace App\Models\UnitUsaha;

use App\Models\UnitUsaha\Barang;
use App\Models\UnitUsaha\PembelianBarang;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DetailPembelianBarang extends Model
{
    protected $table = 'detail_pembelian_barang';
    protected $primaryKey = 'id_detail_pembelian';
    public $timestamps = false;

    protected $fillable = [
        'id_pembelian_barang',
        'id_barang',
        'kuantitas',
        'harga_satuan',
        'subtotal'
    ];

    protected $casts = [
        'kuantitas' => 'decimal:3',
        'harga_satuan' => 'decimal:2',
        'subtotal' => 'decimal:2',
    ];

    protected $appends = [
        'id',
        'itemId',
        'quantity',
        'unitPrice',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_detail_pembelian;
    }

    public function getItemIdAttribute(): string
    {
        return (string) $this->id_barang;
    }

    public function getQuantityAttribute(): float
    {
        return (float) $this->kuantitas;
    }

    public function getUnitPriceAttribute(): float
    {
        return (float) $this->harga_satuan;
    }

    // Relationships

    public function pembelian(): BelongsTo
    {
        return $this->belongsTo(\App\Models\UnitUsaha\PembelianBarang::class, 'id_pembelian_barang', 'id_pembelian_barang');
    }

    public function barang(): BelongsTo
    {
        return $this->belongsTo(\App\Models\UnitUsaha\Barang::class, 'id_barang', 'id_barang');
    }
}
