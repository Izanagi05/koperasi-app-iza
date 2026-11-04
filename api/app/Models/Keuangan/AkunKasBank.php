<?php

namespace App\Models\Keuangan;

use App\Models\Keuangan\TransaksiKeuangan;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class AkunKasBank extends Model
{
    protected $table = 'akun_kas_bank';
    protected $primaryKey = 'id_akun_kas_bank';
    public $timestamps = false;

    protected $fillable = [
        'kode',
        'nama',
        'jenis',
        'nomor_rekening',
        'saldo_awal',
        'tanggal_saldo_awal',
        'aktif'
    ];

    protected $casts = [
        'saldo_awal' => 'decimal:2',
        'tanggal_saldo_awal' => 'date',
        'aktif' => 'boolean',
    ];

    // Relationships

    public function transaksiAsal(): HasMany
    {
        return $this->hasMany(\App\Models\Keuangan\TransaksiKeuangan::class, 'id_akun_kas_asal', 'id_akun_kas_bank');
    }

    public function transaksiTujuan(): HasMany
    {
        return $this->hasMany(\App\Models\Keuangan\TransaksiKeuangan::class, 'id_akun_kas_tujuan', 'id_akun_kas_bank');
    }
}
