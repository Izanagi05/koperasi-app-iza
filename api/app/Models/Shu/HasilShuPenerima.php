<?php

namespace App\Models\Shu;

use App\Models\Keanggotaan\Anggota;
use App\Models\Shu\DetailHasilShu;
use App\Models\Shu\PembayaranShu;
use App\Models\Shu\PeriodeShu;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class HasilShuPenerima extends Model
{
    protected $table = 'hasil_shu_penerima';
    protected $primaryKey = 'id_hasil_shu';

    protected $fillable = [
        'id_periode_shu',
        'id_anggota',
        'id_pengguna',
        'jenis_penerima',
        'nama_penerima_snapshot',
        'nominal_shu_bruto',
        'potongan_pajak',
        'potongan_lain',
        'nominal_shu_bersih',
        'total_dibayar',
        'status_pembayaran'
    ];

    protected $casts = [
        'nominal_shu_bruto' => 'decimal:2',
        'potongan_pajak' => 'decimal:2',
        'potongan_lain' => 'decimal:2',
        'nominal_shu_bersih' => 'decimal:2',
        'total_dibayar' => 'decimal:2',
    ];

    // Relationships

    public function periode(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\PeriodeShu::class, 'id_periode_shu', 'id_periode_shu');
    }

    public function anggota(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keanggotaan\Anggota::class, 'id_anggota', 'id_anggota');
    }

    public function pengguna(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'id_pengguna', 'id');
    }

    public function detail(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\DetailHasilShu::class, 'id_hasil_shu', 'id_hasil_shu');
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\PembayaranShu::class, 'id_hasil_shu', 'id_hasil_shu');
    }
}
