<?php

namespace App\Models\Pinjaman;

use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\Pinjaman\Pinjaman;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PencairanPinjaman extends Model
{
    protected $table = 'pencairan_pinjaman';
    protected $primaryKey = 'id_pencairan';

    protected $fillable = [
        'id_pinjaman',
        'nominal',
        'tanggal_pencairan',
        'metode_pembayaran',
        'nomor_referensi',
        'status',
        'id_transaksi_keuangan',
        'diproses_oleh',
        'catatan'
    ];

    protected $casts = [
        'nominal' => 'decimal:2',
        'tanggal_pencairan' => 'date',
    ];

    // Relationships

    public function pinjaman(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\Pinjaman::class, 'id_pinjaman', 'id_pinjaman');
    }

    public function transaksiKeuangan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keuangan\TransaksiKeuangan::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pemroses(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'diproses_oleh', 'id');
    }
}
