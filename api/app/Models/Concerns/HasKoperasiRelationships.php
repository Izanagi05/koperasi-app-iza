<?php

namespace App\Models\Concerns;

use App\Models\Aset\InventarisAset;
use App\Models\Keanggotaan\Anggota;
use App\Models\Keuangan\TransaksiKeuangan;
use App\Models\Pinjaman\PencairanPinjaman;
use App\Models\Pinjaman\PembayaranPinjaman;
use App\Models\Pinjaman\PersetujuanPinjaman;
use App\Models\Pinjaman\Pinjaman;
use App\Models\Shu\PembayaranShu;
use App\Models\Shu\PeriodeShu;
use App\Models\Shu\SkemaShu;
use App\Models\Simpanan\TransaksiSimpanan;
use App\Models\Sistem\LogAudit;
use App\Models\Sistem\PengaturanSistem;
use App\Models\UnitUsaha\PembelianBarang;
use App\Models\UnitUsaha\PenjualanBarang;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Add this trait to the existing App\Models\User class to expose the
 * Koperasi module relationships without replacing User.php.
 */
trait HasKoperasiRelationships
{
    public function anggota(): HasOne
    {
        return $this->hasOne(Anggota::class, 'id_pengguna', 'id');
    }

    public function transaksiKeuanganDicatat(): HasMany
    {
        return $this->hasMany(TransaksiKeuangan::class, 'dicatat_oleh', 'id');
    }

    public function transaksiKeuanganDiverifikasi(): HasMany
    {
        return $this->hasMany(TransaksiKeuangan::class, 'diverifikasi_oleh', 'id');
    }

    public function transaksiSimpananDicatat(): HasMany
    {
        return $this->hasMany(TransaksiSimpanan::class, 'dicatat_oleh', 'id');
    }

    public function pinjamanDiubah(): HasMany
    {
        return $this->hasMany(Pinjaman::class, 'diubah_oleh', 'id');
    }



    public function pencairanPinjamanDiproses(): HasMany
    {
        return $this->hasMany(PencairanPinjaman::class, 'diproses_oleh', 'id');
    }

    public function pembayaranPinjamanDicatat(): HasMany
    {
        return $this->hasMany(PembayaranPinjaman::class, 'dicatat_oleh', 'id');
    }

    public function pembayaranPinjamanDiverifikasi(): HasMany
    {
        return $this->hasMany(PembayaranPinjaman::class, 'diverifikasi_oleh', 'id');
    }

    public function pembelianBarangDicatat(): HasMany
    {
        return $this->hasMany(PembelianBarang::class, 'dicatat_oleh', 'id');
    }

    public function penjualanBarangDicatat(): HasMany
    {
        return $this->hasMany(PenjualanBarang::class, 'dicatat_oleh', 'id');
    }

    public function skemaShuDibuat(): HasMany
    {
        return $this->hasMany(SkemaShu::class, 'dibuat_oleh', 'id');
    }

    public function skemaShuDisetujui(): HasMany
    {
        return $this->hasMany(SkemaShu::class, 'disetujui_oleh', 'id');
    }

    public function periodeShuDihitung(): HasMany
    {
        return $this->hasMany(PeriodeShu::class, 'dihitung_oleh', 'id');
    }

    public function periodeShuDisetujui(): HasMany
    {
        return $this->hasMany(PeriodeShu::class, 'disetujui_oleh', 'id');
    }

    public function pembayaranShuDicatat(): HasMany
    {
        return $this->hasMany(PembayaranShu::class, 'dicatat_oleh', 'id');
    }

    public function pembayaranShuDiverifikasi(): HasMany
    {
        return $this->hasMany(PembayaranShu::class, 'diverifikasi_oleh', 'id');
    }

    public function logAudit(): HasMany
    {
        return $this->hasMany(LogAudit::class, 'id_pengguna', 'id');
    }

    public function pengaturanSistemDiperbarui(): HasMany
    {
        return $this->hasMany(PengaturanSistem::class, 'diperbarui_oleh', 'id');
    }
}
