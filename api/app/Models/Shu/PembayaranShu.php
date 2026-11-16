<?php

namespace App\Models\Shu;

use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\Shu\HasilShuPenerima;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PembayaranShu extends Model
{
    protected $table = 'pembayaran_shu';
    protected $primaryKey = 'id_pembayaran_shu';

    protected $fillable = [
        'id_hasil_shu',
        'nominal_pembayaran',
        'tanggal_pembayaran',
        'metode_pembayaran',
        'nomor_referensi',
        'status',
        'id_transaksi_keuangan',
        'dicatat_oleh',
        'diverifikasi_oleh',
        'catatan'
    ];

    protected $casts = [
        'nominal_pembayaran' => 'decimal:2',
        'tanggal_pembayaran' => 'date',
    ];

    protected $appends = [
        'id',
        'recipientResultId',
        'paymentDate',
        'amount',
        'method',
        'cashBankAccountId',
        'financeTransactionId',
        'referenceNumber',
        'processedBy',
        'notes',
    ];

    public function getIdAttribute(): string
    {
        return (string) $this->id_pembayaran_shu;
    }

    public function getRecipientResultIdAttribute(): string
    {
        return (string) $this->id_hasil_shu;
    }

    public function getPaymentDateAttribute(): string
    {
        return $this->tanggal_pembayaran ? $this->tanggal_pembayaran->format('Y-m-d') : '';
    }

    public function getAmountAttribute(): float
    {
        return (float) $this->nominal_pembayaran;
    }

    public function getMethodAttribute(): string
    {
        $raw = strtoupper(trim((string) $this->metode_pembayaran));
        return in_array($raw, ['TRANSFER', 'QRIS'], true) ? 'TRANSFER' : 'CASH';
    }

    public function getCashBankAccountIdAttribute(): string
    {
        if ($this->relationLoaded('transaksiKeuangan') && $this->transaksiKeuangan) {
            return (string) ($this->transaksiKeuangan->id_akun_kas_asal ?? '1');
        }
        return $this->getMethodAttribute() === 'TRANSFER' ? '2' : '1';
    }

    public function getFinanceTransactionIdAttribute(): ?string
    {
        return $this->id_transaksi_keuangan ? (string) $this->id_transaksi_keuangan : null;
    }

    public function getReferenceNumberAttribute(): string
    {
        return (string) ($this->nomor_referensi ?: ('SHU-PAY-' . $this->id_pembayaran_shu));
    }

    public function getStatusAttribute($value): string
    {
        $raw = strtolower(trim((string) $value));
        return match ($raw) {
            'dibatalkan', 'cancelled' => 'CANCELLED',
            'menunggu', 'requested' => 'REQUESTED',
            default => 'COMPLETED',
        };
    }

    public function getProcessedByAttribute(): string
    {
        if ($this->relationLoaded('pencatat') && $this->pencatat) {
            return (string) ($this->pencatat->nama_lengkap ?? $this->pencatat->username ?? $this->dicatat_oleh);
        }
        return (string) ($this->dicatat_oleh ?? '1');
    }

    public function getNotesAttribute(): ?string
    {
        return $this->catatan;
    }

    // Relationships

    public function hasilShu(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\HasilShuPenerima::class, 'id_hasil_shu', 'id_hasil_shu');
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
}
