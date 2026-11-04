<?php

namespace App\Models\Pinjaman;

use App\Models\Pinjaman\PembayaranPinjaman;
use App\Models\Pinjaman\PeriodePinjaman;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class AngsuranPinjaman extends Model
{
    protected $table = 'angsuran_pinjaman';
    protected $primaryKey = 'id_angsuran';

    protected $fillable = [
        'id_periode_pinjaman',
        'nomor_angsuran',
        'tanggal_jatuh_tempo',
        'jumlah_pokok',
        'jumlah_jasa',
        'jumlah_biaya_administrasi',
        'total_tagihan',
        'jumlah_dibayar',
        'sisa_tagihan',
        'status'
    ];

    protected $casts = [
        'nomor_angsuran' => 'integer',
        'tanggal_jatuh_tempo' => 'date',
        'jumlah_pokok' => 'decimal:2',
        'jumlah_jasa' => 'decimal:2',
        'jumlah_biaya_administrasi' => 'decimal:2',
        'total_tagihan' => 'decimal:2',
        'jumlah_dibayar' => 'decimal:2',
        'sisa_tagihan' => 'decimal:2',
    ];

    // Relationships

    public function periodePinjaman(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\PeriodePinjaman::class, 'id_periode_pinjaman', 'id_periode_pinjaman');
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\PembayaranPinjaman::class, 'id_angsuran', 'id_angsuran');
    }
}
