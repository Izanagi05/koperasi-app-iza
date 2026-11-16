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

    protected $appends = [
        'id',
        'number',
        'date',
        'memberId',
        'buyerName',
        'lines',
        'total',
        'financeTransactionId',
        'recordedBy',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_penjualan_barang;
    }

    public function getNumberAttribute(): string
    {
        return (string) $this->nomor_penjualan;
    }

    public function getDateAttribute(): string
    {
        return $this->tanggal_penjualan ? $this->tanggal_penjualan->format('Y-m-d') : '';
    }

    public function getMemberIdAttribute(): ?string
    {
        return $this->id_anggota ? (string) $this->id_anggota : null;
    }

    public function getBuyerNameAttribute(): string
    {
        return (string) ($this->nama_pembeli ?: 'Umum');
    }

    public function getLinesAttribute(): array
    {
        $details = $this->relationLoaded('detail') ? $this->detail : $this->detail()->get();
        return $details->map(fn ($d) => [
            'id' => (string) $d->id_detail_penjualan,
            'itemId' => (string) $d->id_barang,
            'quantity' => (float) $d->kuantitas,
            'unitPrice' => (float) $d->harga_jual_satuan,
            'subtotal' => (float) $d->subtotal_penjualan,
            'costOfGoodsUnit' => (float) $d->biaya_perolehan_satuan,
            'subtotalCostOfGoods' => (float) $d->subtotal_hpp,
        ])->values()->all();
    }

    public function getTotalAttribute(): float
    {
        return (float) $this->total_penjualan;
    }

    public function getStatusAttribute($value): string
    {
        $raw = strtolower(trim((string) $value));
        return match ($raw) {
            'draft' => 'DRAFT',
            'completed' => 'COMPLETED',
            'selesai', 'posted', 'dibukukan' => 'POSTED',
            'dibatalkan', 'cancelled', 'batal' => 'CANCELLED',
            default => strtoupper($raw ?: 'POSTED'),
        };
    }

    public function getFinanceTransactionIdAttribute(): ?string
    {
        return $this->id_transaksi_keuangan ? (string) $this->id_transaksi_keuangan : null;
    }

    public function getRecordedByAttribute(): string
    {
        if ($this->relationLoaded('pencatat') && $this->pencatat) {
            return (string) ($this->pencatat->nama_lengkap ?? $this->pencatat->username ?? $this->dicatat_oleh);
        }
        return (string) ($this->dicatat_oleh ?? '1');
    }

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
