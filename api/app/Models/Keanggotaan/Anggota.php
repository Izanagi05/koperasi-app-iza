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
        'nomor_register',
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

    protected $appends = [
        'total_simpanan_pokok',
        'level_akses'
    ];

    protected $casts = [
        'tanggal_lahir' => 'date',
        'diaktifkan_pada' => 'datetime',
    ];

    /**
     * Total Simpanan Pokok yang sah (terverifikasi / diterima).
     * Murni hanya dari transaksi simpanan POKOK.
     */
    public function getTotalSimpananPokokAttribute(): float
    {
        return (float) $this->transaksiSimpanan()
            ->whereHas('simpanan.jenisSimpanan', function ($query) {
                $query->where('kode', 'POKOK');
            })
            ->whereIn('status', ['diterima', 'confirmed', 'terverifikasi'])
            ->sum('nominal');
    }

    /**
     * Level akses dinamis berdasarkan akumulasi Simpanan Pokok:
     * - Level 0: SP < 100.000 (Terkunci / Pending)
     * - Level 1: SP >= 100.000 & < 500.000 (Aktif Dasar, Simpanan Wajib terbuka, Pinjaman terkunci)
     * - Level 2: SP >= 500.000 & < 1.000.000 (Aktif Menengah, Pinjaman terbuka)
     * - Level 3: SP >= 1.000.000 (Full Access, Hak Penuh Koperasi & SHU)
     */
    public function getLevelAksesAttribute(): int
    {
        $sp = $this->total_simpanan_pokok;
        if ($sp >= 1000000) {
            return 3;
        }
        if ($sp >= 500000) {
            return 2;
        }
        if ($sp >= 100000) {
            return 1;
        }
        return 0;
    }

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
   public function setoranAwalSp()
{
    return $this->hasOne(TransaksiSimpanan::class, 'id_anggota', 'id_anggota')
        ->whereHas('simpanan.jenisSimpanan', function ($query) {
            $query->where('kode', 'POKOK');
        })
        ->oldestOfMany('id_transaksi_simpanan');
}

}
