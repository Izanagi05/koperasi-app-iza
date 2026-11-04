<?php

namespace App\Models\Pinjaman;

use App\Models\Pinjaman\PembayaranPinjaman;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DetailPembayaranPinjaman extends Model
{
    protected $table = 'detail_pembayaran_pinjaman';
    protected $primaryKey = 'id_detail_pembayaran';
    public $timestamps = false;

    protected $fillable = [
        'id_pembayaran_pinjaman',
        'jenis_komponen',
        'nominal',
        'catatan'
    ];

    protected $casts = [
        'nominal' => 'decimal:2',
    ];

    // Relationships

    public function pembayaran(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\PembayaranPinjaman::class, 'id_pembayaran_pinjaman', 'id_pembayaran_pinjaman');
    }
}
