<?php

namespace App\Models\UnitUsaha;

use App\Models\UnitUsaha\Barang;
use App\Models\UnitUsaha\PenjualanBarang;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DetailPenjualanBarang extends Model
{
    protected $table = 'detail_penjualan_barang';
    protected $primaryKey = 'id_detail_penjualan';
    public $timestamps = false;

    protected $fillable = [
        'id_penjualan_barang',
        'id_barang',
        'kuantitas',
        'harga_jual_satuan',
        'biaya_perolehan_satuan',
        'subtotal_penjualan',
        'subtotal_hpp'
    ];

    protected $casts = [
        'kuantitas' => 'decimal:3',
        'harga_jual_satuan' => 'decimal:2',
        'biaya_perolehan_satuan' => 'decimal:2',
        'subtotal_penjualan' => 'decimal:2',
        'subtotal_hpp' => 'decimal:2',
    ];

    protected $appends = [
        'id',
        'itemId',
        'quantity',
        'unitPrice',
        'subtotal',
        'costOfGoodsUnit',
        'subtotalCostOfGoods',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_detail_penjualan;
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
        return (float) $this->harga_jual_satuan;
    }

    public function getSubtotalAttribute(): float
    {
        return (float) $this->subtotal_penjualan;
    }

    public function getCostOfGoodsUnitAttribute(): float
    {
        return (float) $this->biaya_perolehan_satuan;
    }

    public function getSubtotalCostOfGoodsAttribute(): float
    {
        return (float) $this->subtotal_hpp;
    }

    // Relationships

    public function penjualan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\UnitUsaha\PenjualanBarang::class, 'id_penjualan_barang', 'id_penjualan_barang');
    }

    public function barang(): BelongsTo
    {
        return $this->belongsTo(\App\Models\UnitUsaha\Barang::class, 'id_barang', 'id_barang');
    }
}
