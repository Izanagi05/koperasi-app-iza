<?php

namespace App\Models\UnitUsaha;

use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\UnitUsaha\DetailPembelianBarang;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PembelianBarang extends Model
{
    protected $table = 'pembelian_barang';
    protected $primaryKey = 'id_pembelian_barang';

    protected $fillable = [
        'nomor_pembelian',
        'tanggal_pembelian',
        'nama_pemasok',
        'total_pembelian',
        'status',
        'id_transaksi_keuangan',
        'dicatat_oleh'
    ];

    protected $casts = [
        'tanggal_pembelian' => 'date',
        'total_pembelian' => 'decimal:2',
    ];

    // Relationships

    public function transaksiKeuangan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keuangan\TransaksiKeuangan::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'dicatat_oleh', 'id');
    }

    public function detail(): HasMany
    {
        return $this->hasMany(\App\Models\UnitUsaha\DetailPembelianBarang::class, 'id_pembelian_barang', 'id_pembelian_barang');
    }
}
