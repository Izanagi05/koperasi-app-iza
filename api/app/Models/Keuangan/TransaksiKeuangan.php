<?php

namespace App\Models\Keuangan;

use App\Models\Keuangan\AkunKasBank;
use App\Models\Keuangan\KategoriTransaksiKeuangan;
use App\Models\Pinjaman\PembayaranPinjaman;
use App\Models\Pinjaman\PencairanPinjaman;
use App\Models\Shu\PembayaranShu;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\UnitUsaha\PembelianBarang;
use App\Models\UnitUsaha\PenjualanBarang;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class TransaksiKeuangan extends Model
{
    protected $table = 'transaksi_keuangan';
    protected $primaryKey = 'id_transaksi_keuangan';

    protected $fillable = [
        'nomor_transaksi',
        'id_kategori_transaksi',
        'nominal',
        'tanggal_transaksi',
        'metode_pembayaran',
        'id_akun_kas_asal',
        'id_akun_kas_tujuan',
        'referensi_modul',
        'referensi_id',
        'deskripsi',
        'status',
        'dicatat_oleh',
        'diverifikasi_oleh',
        'diverifikasi_pada'
    ];

    protected $casts = [
        'nominal' => 'decimal:2',
        'tanggal_transaksi' => 'date',
        'referensi_id' => 'integer',
        'diverifikasi_pada' => 'datetime',
    ];

    // Relationships

    public function kategori(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keuangan\KategoriTransaksiKeuangan::class, 'id_kategori_transaksi', 'id_kategori_transaksi');
    }

    public function akunKasAsal(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keuangan\AkunKasBank::class, 'id_akun_kas_asal', 'id_akun_kas_bank');
    }

    public function akunKasTujuan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keuangan\AkunKasBank::class, 'id_akun_kas_tujuan', 'id_akun_kas_bank');
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'dicatat_oleh', 'id');
    }

    public function pemeriksa(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'diverifikasi_oleh', 'id');
    }

    public function transaksiSimpanan(): HasMany
    {
        return $this->hasMany(\App\Models\Simpanan\TransaksiSimpanan::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pencairanPinjaman(): HasOne
    {
        return $this->hasOne(\App\Models\Pinjaman\PencairanPinjaman::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pembayaranPinjaman(): HasOne
    {
        return $this->hasOne(\App\Models\Pinjaman\PembayaranPinjaman::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pembelianBarang(): HasOne
    {
        return $this->hasOne(\App\Models\UnitUsaha\PembelianBarang::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function penjualanBarang(): HasOne
    {
        return $this->hasOne(\App\Models\UnitUsaha\PenjualanBarang::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }

    public function pembayaranShu(): HasOne
    {
        return $this->hasOne(\App\Models\Shu\PembayaranShu::class, 'id_transaksi_keuangan', 'id_transaksi_keuangan');
    }
}
