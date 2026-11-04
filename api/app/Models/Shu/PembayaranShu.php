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
