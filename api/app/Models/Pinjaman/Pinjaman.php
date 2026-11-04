<?php

namespace App\Models\Pinjaman;

use App\Models\Keanggotaan\Anggota;
use App\Models\Pinjaman\JenisPinjaman;
use App\Models\Pinjaman\PembayaranPinjaman;
use App\Models\Pinjaman\PencairanPinjaman;
use App\Models\Pinjaman\PeriodePinjaman;
use App\Models\Pinjaman\PersetujuanPinjaman;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Pinjaman extends Model
{
    protected $table = 'pinjaman';
    protected $primaryKey = 'id_pinjaman';

    protected $fillable = [
        'id_anggota',
        'id_jenis_pinjaman',
        'nomor_pengajuan',
        'skema_pembayaran',
        'jumlah_pokok_pengajuan',
        'jumlah_pokok_disetujui',
        'tenor_bulan_diajukan',
        'tenor_bulan_disetujui',
        'tujuan',
        'status',
        'total_kewajiban',
        'sisa_pinjaman',
        'diubah_oleh',
        'tanggal_pengajuan',
        'diajukan_pada',
        'disetujui_pada',
        'dicairkan_pada',
        'dilunasi_pada'
    ];

    protected $casts = [
        'jumlah_pokok_pengajuan' => 'decimal:2',
        'jumlah_pokok_disetujui' => 'decimal:2',
        'tenor_bulan_diajukan' => 'integer',
        'tenor_bulan_disetujui' => 'integer',
        'total_kewajiban' => 'decimal:2',
        'sisa_pinjaman' => 'decimal:2',
        'tanggal_pengajuan' => 'date',
        'diajukan_pada' => 'datetime',
        'disetujui_pada' => 'datetime',
        'dicairkan_pada' => 'datetime',
        'dilunasi_pada' => 'datetime',
    ];

    // Relationships

    public function anggota(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keanggotaan\Anggota::class, 'id_anggota', 'id_anggota');
    }

    public function jenisPinjaman(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Pinjaman\JenisPinjaman::class, 'id_jenis_pinjaman', 'id_jenis_pinjaman');
    }

    public function pengubah(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'diubah_oleh', 'id');
    }

    public function pencairan(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\PencairanPinjaman::class, 'id_pinjaman', 'id_pinjaman');
    }

    public function periode(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\PeriodePinjaman::class, 'id_pinjaman', 'id_pinjaman');
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\PembayaranPinjaman::class, 'id_pinjaman', 'id_pinjaman');
    }
}
