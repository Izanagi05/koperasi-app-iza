<?php

namespace App\Models\Pinjaman;

use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\Pinjaman\AngsuranPinjaman;
use App\Models\Pinjaman\DetailPembayaranPinjaman;
use App\Models\Pinjaman\Pinjaman;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PembayaranPinjaman extends Model
{
    protected $table = 'pembayaran_pinjaman';
    protected $primaryKey = 'id_pembayaran_pinjaman';

    protected $fillable = [
        'id_pinjaman',
        'id_angsuran',
        'nominal',
        'tanggal_pembayaran',
        'metode_pembayaran',
        'nomor_kwitansi',
        'status',
        'id_transaksi_keuangan',
        'dicatat_oleh',
        'diverifikasi_oleh',
        'diverifikasi_pada',
        'catatan'
    ];

    protected $casts = [
        'nominal' => 'decimal:2',
        'tanggal_pembayaran' => 'date',
        'diverifikasi_pada' => 'datetime',
    ];

    // Relationships

    public function pinjaman(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\Pinjaman::class, 'id_pinjaman', 'id_pinjaman');
    }

    public function angsuran(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\AngsuranPinjaman::class, 'id_angsuran', 'id_angsuran');
    }

    public function transaksiKeuangan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keuangan\TransaksiKeuangan::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'dicatat_oleh', 'id');
    }

    public function pemeriksa(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'diverifikasi_oleh', 'id');
    }

    public function detail(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\DetailPembayaranPinjaman::class, 'id_pembayaran_pinjaman', 'id_pembayaran_pinjaman');
    }
}
