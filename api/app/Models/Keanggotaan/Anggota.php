<?php

namespace App\Models\Keanggotaan;
use App\Models\Pinjaman\Pinjaman;
use App\Models\Shu\HasilShuPenerima;
use App\Models\Simpanan\Simpanan;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\UnitUsaha\PenjualanBarang;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Anggota extends Model
{
    protected $table = 'anggota';
    protected $primaryKey = 'id_anggota';

    protected $fillable = [
        'id_pengguna',
        'nomor_anggota',
        'nama_lengkap',
        'nik',
        'foto_ktp',
        'tempat_lahir',
        'tanggal_lahir',
        'jenis_kelamin',
        'alamat',
        'nomor_telepon',
        'email',
        'pekerjaan',
        'nama_perusahaan',
        'jabatan',
        'alamat_pekerjaan',
        'status_keanggotaan',
        'diaktifkan_pada'
    ];

    protected $casts = [
        'tanggal_lahir' => 'date',
        'diaktifkan_pada' => 'datetime',
    ];

    // Relationships

    public function pengguna(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'id_pengguna', 'id');
    }

    public function simpanan(): HasMany
    {
        return $this->hasMany(\App\Models\Simpanan\Simpanan::class, 'id_anggota', 'id_anggota');
    }

    public function transaksiSimpanan(): HasMany
    {
        return $this->hasMany(\App\Models\Simpanan\TransaksiSimpanan::class, 'id_anggota', 'id_anggota');
    }

    public function pinjaman(): HasMany
    {
        return $this->hasMany(\App\Models\Pinjaman\Pinjaman::class, 'id_anggota', 'id_anggota');
    }

    public function penjualanBarang(): HasMany
    {
        return $this->hasMany(\App\Models\UnitUsaha\PenjualanBarang::class, 'id_anggota', 'id_anggota');
    }

    public function hasilShu(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\HasilShuPenerima::class, 'id_anggota', 'id_anggota');
    }
}
