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

    protected $appends = [
        'id',
        'code',
        'categoryId',
        'name',
        'unit',
        'minimumStock',
        'currentStock',
        'averageCost',
        'sellingPrice',
        'isActive',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_barang;
    }

    public function getCodeAttribute(): string
    {
        return (string) $this->kode_barang;
    }

    public function getCategoryIdAttribute(): ?string
    {
        return $this->id_kategori_barang ? (string) $this->id_kategori_barang : null;
    }

    public function getNameAttribute(): string
    {
        return (string) $this->nama_barang;
    }

    public function getUnitAttribute(): string
    {
        return (string) $this->satuan;
    }

    public function getMinimumStockAttribute(): float
    {
        return 10.0;
    }

    public function getCurrentStockAttribute(): float
    {
        return (float) $this->stok_saat_ini;
    }

    public function getAverageCostAttribute(): float
    {
        if ($this->relationLoaded('detailPembelian') && $this->detailPembelian->isNotEmpty()) {
            $totalQty = (float) $this->detailPembelian->sum('kuantitas');
            $totalSub = (float) $this->detailPembelian->sum('subtotal');
            if ($totalQty > 0) {
                return round($totalSub / $totalQty, 2);
            }
        }
        $avg = \Illuminate\Support\Facades\DB::table('detail_pembelian_barang')
            ->where('id_barang', $this->id_barang)
            ->selectRaw('CASE WHEN SUM(kuantitas) > 0 THEN SUM(subtotal) / SUM(kuantitas) ELSE 0 END as avg_cost')
            ->value('avg_cost');
        if ($avg && (float) $avg > 0) {
            return round((float) $avg, 2);
        }
        return round((float) $this->harga_jual_standar * 0.8, 2);
    }

    public function getSellingPriceAttribute(): float
    {
        return (float) $this->harga_jual_standar;
    }

    public function getIsActiveAttribute(): bool
    {
        return (bool) $this->aktif;
    }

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
