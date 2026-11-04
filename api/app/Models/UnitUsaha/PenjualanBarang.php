<?php

namespace App\Models\UnitUsaha;

use App\Models\Keanggotaan\Anggota;
use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\UnitUsaha\DetailPenjualanBarang;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PenjualanBarang extends Model
{
    protected $table = 'penjualan_barang';
    protected $primaryKey = 'id_penjualan_barang';

    protected $fillable = [
        'nomor_penjualan',
        'tanggal_penjualan',
        'id_anggota',
        'nama_pembeli',
        'total_penjualan',
        'status',
        'id_transaksi_keuangan',
        'dicatat_oleh'
    ];

    protected $casts = [
        'tanggal_penjualan' => 'date',
        'total_penjualan' => 'decimal:2',
    ];

    // Relationships

    public function anggota(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keanggotaan\Anggota::class, 'id_anggota', 'id_anggota');
    }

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
        return $this->hasMany(\App\Models\UnitUsaha\DetailPenjualanBarang::class, 'id_penjualan_barang', 'id_penjualan_barang');
    }
}
