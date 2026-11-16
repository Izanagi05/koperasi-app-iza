<?php

namespace Tests\Feature;

use App\Models\Keanggotaan\Anggota;
use App\Models\Simpanan\JenisSimpanan;
use App\Models\Simpanan\Simpanan;
use App\Models\User;
use App\Services\NomorUnikService;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TransaksiSimpananSequenceTest extends TestCase
{
    public function test_transaksi_simpanan_menghasilkan_nomor_unik_dan_sequence_yang_sinkron_tanpa_error_23505(): void
    {
        $admin = User::whereHas('peran', fn($q) => $q->where('nama', 'admin'))->first();
        if (!$admin) {
            $this->markTestSkipped('Admin user belum tersedia.');
        }

        $anggota = Anggota::where('status_keanggotaan', 'aktif')->first();
        if (!$anggota) {
            $this->markTestSkipped('Anggota aktif belum tersedia.');
        }

        $jenisWajib = JenisSimpanan::where('kode', 'WAJIB')->first();
        if (!$jenisWajib) {
            $this->markTestSkipped('Jenis simpanan WAJIB belum tersedia.');
        }

        // Ambil max id transaksi keuangan sebelum insert
        $maxBefore = (int) (DB::table('transaksi_keuangan')->max('id_transaksi_keuangan') ?? 0);

        // Simulasi input transaksi simpanan diterima oleh admin (memanggil KeuanganService::recordSimpanan)
        $response = $this->actingAs($admin, 'api')->postJson('/api/transaksi-simpanan', [
            'id_anggota' => $anggota->id_anggota,
            'id_jenis_simpanan' => $jenisWajib->id_jenis_simpanan,
            'nominal' => 50000,
            'tanggal_pembayaran' => now()->toDateString(),
            'metode_pembayaran' => 'tunai',
            'jenis_transaksi' => 'setor',
            'status' => 'diterima',
            'id_akun_kas_bank' => 1,
            'catatan' => 'Uji sequence dan nomor transaksi keuangan',
        ]);

        if ($response->status() !== 201) {
            dump($response->json());
        }
        $response->assertStatus(201);
        $data = $response->json('data');

        $this->assertNotNull($data);
        $this->assertNotNull($data['transaksi_keuangan'] ?? null);

        $trxKeuangan = $data['transaksi_keuangan'];
        $this->assertGreaterThan($maxBefore, $trxKeuangan['id_transaksi_keuangan']);

        // Nomor transaksi harus berdasarkan data yang ada (bukan di-reset ke 0001)
        $this->assertStringContainsString('TRX-SIMP-IN-', $trxKeuangan['nomor_transaksi']);
        $this->assertStringNotContainsString('-0001', $trxKeuangan['nomor_transaksi']);
    }

    public function test_aktivasi_anggota_setelah_setor_sp_berhasil_tanpa_error_total_sp_kalkulasi(): void
    {
        $admin = User::whereHas('peran', fn($q) => $q->where('nama', 'admin'))->first();
        if (!$admin) {
            $this->markTestSkipped('Admin user belum tersedia.');
        }

        $jenisPokok = JenisSimpanan::where('kode', 'POKOK')->first();
        if (!$jenisPokok) {
            $this->markTestSkipped('Jenis simpanan POKOK belum tersedia.');
        }

        $idKas = DB::table('akun_kas_bank')->value('id_akun_kas_bank') ?? 1;

        // Buat user calon_anggota dan profil anggota baru yang belum memiliki transaksi SP
        $idPeranCalon = DB::table('peran')->where('nama', 'calon_anggota')->value('id_peran') ?? 2;
        $uniq = time() . rand(100, 999);
        $user = User::create([
            'name' => 'Calon Uji ' . $uniq,
            'email' => 'calon_uji_' . $uniq . '@example.com',
            'password' => bcrypt('password123'),
            'id_peran' => $idPeranCalon,
            'status' => 'aktif',
        ]);

        $anggota = Anggota::create([
            'id_user' => $user->id,
            'nomor_anggota' => 'REG-' . date('Ym') . '-' . substr($uniq, -4),
            'nama_lengkap' => $user->name,
            'nik' => substr('320101' . $uniq . '00000000', 0, 16),
            'jenis_kelamin' => 'L',
            'tempat_lahir' => 'Jakarta',
            'tanggal_lahir' => '1995-01-01',
            'alamat' => 'Jl. Test No. ' . $uniq,
            'no_telepon' => '0812' . substr($uniq, -8),
            'status_keanggotaan' => 'menunggu_sp',
            'tanggal_registrasi' => now(),
        ]);

        try {
            $response = $this->actingAs($admin, 'api')->postJson('/api/transaksi-simpanan', [
                'id_anggota' => $anggota->id_anggota,
                'id_jenis_simpanan' => $jenisPokok->id_jenis_simpanan,
                'nominal' => 100000,
                'tanggal_pembayaran' => now()->toDateString(),
                'metode_pembayaran' => 'QRIS',
                'jenis_transaksi' => 'setor',
                'status' => 'diterima',
                'id_akun_kas_bank' => $idKas,
                'catatan' => 'Setoran Simpanan Pokok Aktivasi',
            ]);

            $response->assertStatus(201);
            $anggotaFresh = $anggota->fresh();
            $this->assertEquals('aktif', $anggotaFresh->status_keanggotaan);
            $this->assertNotNull($anggotaFresh->diaktifkan_pada);
            $this->assertStringStartsWith('ANG-', $anggotaFresh->nomor_anggota);
        } finally {
            // Bersihkan data uji
            DB::table('transaksi_simpanan')->where('id_anggota', $anggota->id_anggota)->delete();
            DB::table('simpanan')->where('id_anggota', $anggota->id_anggota)->delete();
            $anggota->delete();
            $user->delete();
        }
    }
}
