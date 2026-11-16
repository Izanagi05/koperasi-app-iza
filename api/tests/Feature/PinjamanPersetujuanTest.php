<?php

namespace Tests\Feature;

use App\Models\Pinjaman\Pinjaman;
use App\Models\User;
use Tests\TestCase;

class PinjamanPersetujuanTest extends TestCase
{
    public function test_ketua_bisa_menyetujui_lebih_dahulu_tanpa_harus_menunggu_bendahara(): void
    {
        $ketua = User::whereHas('peran', fn($q) => $q->where('nama', 'ketua'))->first();
        $bendahara = User::whereHas('peran', fn($q) => $q->where('nama', 'bendahara'))->first();

        if (!$ketua || !$bendahara) {
            $this->markTestSkipped('User ketua atau bendahara belum tersedia di database seeder.');
        }

        // Ambil pinjaman pertama untuk pengujian
        $pinjaman = Pinjaman::first();
        if (!$pinjaman) {
            $this->markTestSkipped('Pinjaman belum tersedia di database.');
        }

        // Simpan state asli untuk direstore setelah test selesai
        $originalStatus = $pinjaman->status;
        $originalPenyetuju1 = $pinjaman->id_penyetuju_satu;
        $originalPenyetuju2 = $pinjaman->id_penyetuju_dua;

        // Reset status dan persetujuan untuk pengujian
        $pinjaman->id_penyetuju_satu = null;
        $pinjaman->waktu_penyetujuan_satu = null;
        $pinjaman->id_penyetuju_dua = null;
        $pinjaman->waktu_penyetujuan_dua = null;
        $pinjaman->status = 'diajukan';
        $pinjaman->save();

        // 1. Ketua menyetujui lebih dahulu (sebelumnya gagal 422)
        $responseKetua = $this->actingAs($ketua, 'api')->patchJson("/api/pinjaman/{$pinjaman->id_pinjaman}/setujui", [
            'jumlah_pokok_disetujui' => $pinjaman->jumlah_pokok_pengajuan,
            'tenor_bulan_disetujui' => $pinjaman->tenor_bulan_diajukan,
        ]);

        $responseKetua->assertStatus(200);
        $pinjamanFresh = $pinjaman->fresh();
        $this->assertEquals($ketua->id, $pinjamanFresh->id_penyetuju_dua);
        $this->assertNull($pinjamanFresh->id_penyetuju_satu);
        $this->assertEquals('diajukan', $pinjamanFresh->status);

        // 2. Ketua mencoba menyetujui lagi (harus ditolak karena penyetuju harus berbeda)
        $responseKetuaLagi = $this->actingAs($ketua, 'api')->patchJson("/api/pinjaman/{$pinjaman->id_pinjaman}/setujui");
        $responseKetuaLagi->assertStatus(422);

        // 3. Bendahara menyetujui kedua
        $responseBendahara = $this->actingAs($bendahara, 'api')->patchJson("/api/pinjaman/{$pinjaman->id_pinjaman}/setujui");
        $responseBendahara->assertStatus(200);

        $pinjamanFinal = $pinjaman->fresh();
        $this->assertEquals($bendahara->id, $pinjamanFinal->id_penyetuju_satu);
        $this->assertEquals($ketua->id, $pinjamanFinal->id_penyetuju_dua);
        $this->assertEquals('disetujui', $pinjamanFinal->status);
        $this->assertNotNull($pinjamanFinal->disetujui_pada);
    }

    public function test_bendahara_bisa_menyetujui_lebih_dahulu_lalu_ketua_kedua(): void
    {
        $ketua = User::whereHas('peran', fn($q) => $q->where('nama', 'ketua'))->first();
        $bendahara = User::whereHas('peran', fn($q) => $q->where('nama', 'bendahara'))->first();

        if (!$ketua || !$bendahara) {
            $this->markTestSkipped('User ketua atau bendahara belum tersedia di database seeder.');
        }

        $pinjaman = Pinjaman::first();
        if (!$pinjaman) {
            $this->markTestSkipped('Pinjaman belum tersedia di database.');
        }

        // Reset status
        $pinjaman->id_penyetuju_satu = null;
        $pinjaman->waktu_penyetujuan_satu = null;
        $pinjaman->id_penyetuju_dua = null;
        $pinjaman->waktu_penyetujuan_dua = null;
        $pinjaman->status = 'diajukan';
        $pinjaman->save();

        // 1. Bendahara menyetujui lebih dahulu
        $responseBendahara = $this->actingAs($bendahara, 'api')->patchJson("/api/pinjaman/{$pinjaman->id_pinjaman}/setujui");
        $responseBendahara->assertStatus(200);

        $pinjamanFresh = $pinjaman->fresh();
        $this->assertEquals($bendahara->id, $pinjamanFresh->id_penyetuju_satu);
        $this->assertNull($pinjamanFresh->id_penyetuju_dua);
        $this->assertEquals('diajukan', $pinjamanFresh->status);

        // 2. Ketua menyetujui kedua
        $responseKetua = $this->actingAs($ketua, 'api')->patchJson("/api/pinjaman/{$pinjaman->id_pinjaman}/setujui", [
            'jumlah_pokok_disetujui' => $pinjaman->jumlah_pokok_pengajuan,
            'tenor_bulan_disetujui' => $pinjaman->tenor_bulan_diajukan,
        ]);
        $responseKetua->assertStatus(200);

        $pinjamanFinal = $pinjaman->fresh();
        $this->assertEquals($bendahara->id, $pinjamanFinal->id_penyetuju_satu);
        $this->assertEquals($ketua->id, $pinjamanFinal->id_penyetuju_dua);
        $this->assertEquals('disetujui', $pinjamanFinal->status);
    }
}
