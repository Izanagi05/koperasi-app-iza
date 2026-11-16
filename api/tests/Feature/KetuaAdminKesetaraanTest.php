<?php

namespace Tests\Feature;

use App\Models\Keanggotaan\Anggota;
use App\Models\Pinjaman\Pinjaman;
use App\Models\Simpanan\Simpanan;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class KetuaAdminKesetaraanTest extends TestCase
{
    protected ?User $ketua = null;

    protected function setUp(): void
    {
        parent::setUp();
        $this->ketua = User::whereHas('peran', fn($q) => $q->where('nama', 'ketua'))->first();
    }

    public function test_ketua_memiliki_akses_ke_log_audit(): void
    {
        if (!$this->ketua) {
            $this->markTestSkipped('User ketua belum tersedia.');
        }

        $response = $this->actingAs($this->ketua, 'api')->getJson('/api/log-audit');
        $this->assertContains($response->status(), [200, 404]);
    }

    public function test_ketua_bisa_mengakses_tambah_anggota_lama_dan_manual(): void
    {
        if (!$this->ketua) {
            $this->markTestSkipped('User ketua belum tersedia.');
        }

        // Test bahwa endpoint tidak mengembalikan 403 Forbidden untuk ketua
        $responseManual = $this->actingAs($this->ketua, 'api')->postJson('/api/anggota/tambah-manual', []);
        $this->assertNotEquals(403, $responseManual->status(), 'Ketua tidak boleh menerima 403 pada tambah-manual');

        $responseLama = $this->actingAs($this->ketua, 'api')->postJson('/api/anggota/tambahAnggotaLama', []);
        $this->assertNotEquals(403, $responseLama->status(), 'Ketua tidak boleh menerima 403 pada tambahAnggotaLama');
    }

    public function test_ketua_bisa_mengakses_update_pembayaran_pinjaman(): void
    {
        if (!$this->ketua) {
            $this->markTestSkipped('User ketua belum tersedia.');
        }

        $response = $this->actingAs($this->ketua, 'api')->putJson('/api/pembayaran-pinjaman/999999', [
            'nominal' => 100000,
        ]);

        // Harus 404/422 bukan 403 Forbidden
        $this->assertNotEquals(403, $response->status(), 'Ketua tidak boleh menerima 403 pada update pembayaran pinjaman');
    }

    public function test_ketua_bisa_mengakses_update_dan_destroy_pinjaman(): void
    {
        if (!$this->ketua) {
            $this->markTestSkipped('User ketua belum tersedia.');
        }

        $responsePut = $this->actingAs($this->ketua, 'api')->putJson('/api/pinjaman/999999', []);
        $this->assertNotEquals(403, $responsePut->status(), 'Ketua tidak boleh menerima 403 pada put pinjaman');

        $responseDel = $this->actingAs($this->ketua, 'api')->deleteJson('/api/pinjaman/999999');
        $this->assertNotEquals(403, $responseDel->status(), 'Ketua tidak boleh menerima 403 pada delete pinjaman');
    }

    public function test_ketua_bisa_mengakses_update_dan_destroy_simpanan(): void
    {
        if (!$this->ketua) {
            $this->markTestSkipped('User ketua belum tersedia.');
        }

        $responsePost = $this->actingAs($this->ketua, 'api')->postJson('/api/simpanan', []);
        $this->assertNotEquals(403, $responsePost->status(), 'Ketua tidak boleh menerima 403 pada post simpanan');

        $responseDel = $this->actingAs($this->ketua, 'api')->deleteJson('/api/simpanan/999999');
        $this->assertNotEquals(403, $responseDel->status(), 'Ketua tidak boleh menerima 403 pada delete simpanan');
    }
}
