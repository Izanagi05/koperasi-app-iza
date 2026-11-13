<?php

namespace App\Models\Simpanan;

use App\Models\Keanggotaan\Anggota;
use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\Simpanan\Simpanan;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class TransaksiSimpanan extends Model
{
    protected $table = 'transaksi_simpanan';
    protected $primaryKey = 'id_transaksi_simpanan';

    protected $fillable = [
        'id_simpanan',
        'id_anggota',
        'nominal',
        'tanggal_pembayaran',
        'metode_pembayaran',
        'bukti_pembayaran',
        'periode',
        'status',
        'id_transaksi_keuangan',
        'dicatat_oleh',
        'catatan'
    ];

    protected $casts = [
        'nominal' => 'decimal:2',
        'tanggal_pembayaran' => 'date',
    ];

    // Relationships

    public function simpanan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Simpanan\Simpanan::class, 'id_simpanan', 'id_simpanan');
    }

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
}
