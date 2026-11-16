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

    protected $appends = [
        'id',
        'paymentId',
        'componentType',
        'amount',
        'notes',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_detail_pembayaran;
    }

    public function getPaymentIdAttribute(): string
    {
        return (string) $this->id_pembayaran_pinjaman;
    }

    public function getComponentTypeAttribute(): string
    {
        return match (strtolower((string) $this->jenis_komponen)) {
            'pokok', 'principal' => 'PRINCIPAL',
            'jasa', 'service' => 'SERVICE',
            'administrasi', 'admin' => 'ADMIN',
            'denda', 'fee' => 'FEE',
            default => 'OTHER',
        };
    }

    public function getAmountAttribute(): float
    {
        return (float) $this->nominal;
    }

    public function getNotesAttribute(): ?string
    {
        return $this->catatan;
    }

    // Relationships

    public function pembayaran(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\PembayaranPinjaman::class, 'id_pembayaran_pinjaman', 'id_pembayaran_pinjaman');
    }
}
