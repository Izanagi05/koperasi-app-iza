<?php

namespace Tests\Feature;

use App\Models\Pinjaman\JenisPinjaman;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Sistem\PengaturanSistem;
use App\Models\User;
use Tests\TestCase;

class KetuaMasterDataTest extends TestCase
{
    public function test_ketua_bisa_mengakses_dan_mengubah_jenis_simpanan(): void
    {
        $ketua = User::whereHas('peran', fn($q) => $q->where('nama', 'ketua'))->first();
        $anggota = User::whereHas('peran', fn($q) => $q->where('nama', 'anggota'))->first();

        if (!$ketua || !$anggota) {
            $this->markTestSkipped('User ketua atau anggota belum tersedia.');
        }

        // Ambil jenis simpanan POKOK
        $sp = JenisSimpanan::where('kode', 'POKOK')->first();
        if (!$sp) {
            $this->markTestSkipped('Jenis simpanan POKOK belum ada.');
        }

        // 1. Ketua bisa melihat detail jenis simpanan POKOK (sebelumnya ada bug salah return 422 tidak boleh dihapus)
        $respShow = $this->actingAs($ketua, 'api')->getJson("/api/jenis-simpanan/{$sp->id_jenis_simpanan}");
        $respShow->assertStatus(200);
        $this->assertEquals('POKOK', $respShow->json('data.kode'));

        // 2. Ketua bisa mengubah deskripsi atau nama jenis simpanan POKOK tanpa pesan salah 422
        $originalDesc = $sp->deskripsi;
        $respUpdate = $this->actingAs($ketua, 'api')->putJson("/api/jenis-simpanan/{$sp->id_jenis_simpanan}", [
            'deskripsi' => 'Simpanan pokok resmi koperasi diperbarui oleh Ketua',
        ]);
        $respUpdate->assertStatus(200);

        // Kembalikan deskripsi asli
        $sp->deskripsi = $originalDesc;
        $sp->save();

        // 3. Ketua bisa membuat jenis simpanan baru
        $kodeBaru = 'TEST_' . time();
        $respCreate = $this->actingAs($ketua, 'api')->postJson('/api/jenis-simpanan', [
            'kode' => $kodeBaru,
            'nama' => 'Simpanan Test Ketua',
            'nominal_standar' => 50000,
            'wajib_dibayar' => false,
            'status_aktif' => true,
        ]);
        $respCreate->assertStatus(201);
        $idBaru = $respCreate->json('data.id_jenis_simpanan');

        // 4. Ketua bisa menghapus jenis simpanan baru tersebut
        $respDelete = $this->actingAs($ketua, 'api')->deleteJson("/api/jenis-simpanan/{$idBaru}");
        $respDelete->assertStatus(200);

        // 5. Anggota biasa DITOLAK (403 Forbidden) saat mencoba membuat jenis simpanan
        $respForbidden = $this->actingAs($anggota, 'api')->postJson('/api/jenis-simpanan', [
            'kode' => 'ILLEGAL_ANGGOTA',
            'nama' => 'Simpanan Ilegal Anggota',
        ]);
        $respForbidden->assertStatus(403);
    }

    public function test_ketua_bisa_mengelola_pengaturan_sistem(): void
    {
        $ketua = User::whereHas('peran', fn($q) => $q->where('nama', 'ketua'))->first();
        $anggota = User::whereHas('peran', fn($q) => $q->where('nama', 'anggota'))->first();

        if (!$ketua || !$anggota) {
            $this->markTestSkipped('User ketua atau anggota belum tersedia.');
        }

        $kunciTest = 'test.setting.ketua.' . time();

        // 1. Ketua membuat pengaturan sistem baru
        $respCreate = $this->actingAs($ketua, 'api')->postJson('/api/pengaturan-sistem', [
            'kunci_pengaturan' => $kunciTest,
            'nilai_pengaturan' => 'nilai_awal',
            'tipe_nilai' => 'string',
            'deskripsi' => 'Pengaturan uji coba oleh Ketua',
        ]);
        $respCreate->assertStatus(201);
        $idPengaturan = $respCreate->json('data.id_pengaturan');

        // 2. Ketua memperbarui pengaturan sistem
        $respUpdate = $this->actingAs($ketua, 'api')->putJson("/api/pengaturan-sistem/{$idPengaturan}", [
            'nilai_pengaturan' => 'nilai_diperbarui',
        ]);
        $respUpdate->assertStatus(200);
        $this->assertEquals('nilai_diperbarui', $respUpdate->json('data.nilai_pengaturan'));

        // 3. Bersihkan data test
        PengaturanSistem::where('id_pengaturan', $idPengaturan)->delete();

        // 4. Anggota biasa DITOLAK (403 Forbidden)
        $respForbidden = $this->actingAs($anggota, 'api')->postJson('/api/pengaturan-sistem', [
            'kunci_pengaturan' => 'illegal.key',
            'nilai_pengaturan' => 'illegal',
        ]);
        $respForbidden->assertStatus(403);
    }

    public function test_ketua_bisa_mengelola_jenis_pinjaman(): void
    {
        $ketua = User::whereHas('peran', fn($q) => $q->where('nama', 'ketua'))->first();
        $anggota = User::whereHas('peran', fn($q) => $q->where('nama', 'anggota'))->first();

        if (!$ketua || !$anggota) {
            $this->markTestSkipped('User ketua atau anggota belum tersedia.');
        }

        // 1. Ketua membuat jenis pinjaman baru
        $namaPinjaman = 'Pinjaman Khusus Ketua ' . time();
        $respCreate = $this->actingAs($ketua, 'api')->postJson('/api/jenis-pinjaman', [
            'nama' => $namaPinjaman,
            'minimal_pinjaman' => 1000000,
            'maksimal_pinjaman' => 10000000,
            'biaya_administrasi' => 25000,
            'periode_biaya_bulan' => 1,
            'status' => 'aktif',
        ]);
        $respCreate->assertStatus(201);
        $idJenisPinjaman = $respCreate->json('data.id_jenis_pinjaman');

        // 2. Ketua mengupdate jenis pinjaman
        $respUpdate = $this->actingAs($ketua, 'api')->putJson("/api/jenis-pinjaman/{$idJenisPinjaman}", [
            'maksimal_pinjaman' => 15000000,
        ]);
        $respUpdate->assertStatus(200);

        // 3. Ketua menghapus jenis pinjaman uji coba
        $respDelete = $this->actingAs($ketua, 'api')->deleteJson("/api/jenis-pinjaman/{$idJenisPinjaman}");
        $respDelete->assertStatus(200);

        // 4. Anggota biasa DITOLAK (403 Forbidden)
        $respForbidden = $this->actingAs($anggota, 'api')->postJson('/api/jenis-pinjaman', [
            'nama' => 'Pinjaman Ilegal Anggota',
            'minimal_pinjaman' => 100000,
            'maksimal_pinjaman' => 500000,
        ]);
        $respForbidden->assertStatus(403);
    }
}
