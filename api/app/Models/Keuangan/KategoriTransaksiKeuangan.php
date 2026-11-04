<?php

namespace App\Models\Keuangan;

use App\Models\Keuangan\TransaksiKeuangan;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class KategoriTransaksiKeuangan extends Model
{
    protected $table = 'kategori_transaksi_keuangan';
    protected $primaryKey = 'id_kategori_transaksi';
    public $timestamps = false;

    protected $fillable = [
        'kode',
        'nama',
        'arah_transaksi',
        'kelompok_laporan',
        'pos_laporan',
        'perlu_verifikasi',
        'status_aktif',
        'deskripsi'
    ];

    protected $casts = [
        'perlu_verifikasi' => 'boolean',
        'status_aktif' => 'boolean',
    ];

    // Relationships

    public function transaksiKeuangan(): HasMany
    {
        return $this->hasMany(\App\Models\Keuangan\TransaksiKeuangan::class, 'id_kategori_transaksi', 'id_kategori_transaksi');
    }
}
