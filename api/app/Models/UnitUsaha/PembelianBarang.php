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

    protected $appends = [
        'id',
        'number',
        'date',
        'supplierName',
        'lines',
        'total',
        'financeTransactionId',
        'recordedBy',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_pembelian_barang;
    }

    public function getNumberAttribute(): string
    {
        return (string) $this->nomor_pembelian;
    }

    public function getDateAttribute(): string
    {
        return $this->tanggal_pembelian ? $this->tanggal_pembelian->format('Y-m-d') : '';
    }

    public function getSupplierNameAttribute(): string
    {
        return (string) $this->nama_pemasok;
    }

    public function getLinesAttribute(): array
    {
        $details = $this->relationLoaded('detail') ? $this->detail : $this->detail()->get();
        return $details->map(fn ($d) => [
            'id' => (string) $d->id_detail_pembelian,
            'itemId' => (string) $d->id_barang,
            'quantity' => (float) $d->kuantitas,
            'unitPrice' => (float) $d->harga_satuan,
            'subtotal' => (float) $d->subtotal,
        ])->values()->all();
    }

    public function getTotalAttribute(): float
    {
        return (float) $this->total_pembelian;
    }

    public function getStatusAttribute($value): string
    {
        $raw = strtolower(trim((string) $value));
        return match ($raw) {
            'draft' => 'DRAFT',
            'diterima', 'received' => 'RECEIVED',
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
