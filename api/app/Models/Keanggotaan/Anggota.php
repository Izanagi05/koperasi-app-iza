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
     * Accessor untuk foto_ktp agar selalu mengembalikan Full URL yang siap ditampilkan di frontend.
     */
    public function getFotoKtpAttribute(?string $value): ?string
    {
        if (empty($value)) {
            return null;
        }

        if (preg_match('#^(https?://|data:|blob:)#i', $value)) {
            return $value;
        }

        $baseUrl = request() && request()->getHttpHost()
            ? request()->schemeAndHttpHost()
            : rtrim(config('app.url'), '/');

        $cleanPublic = ltrim(preg_replace('#^/?storage/#', '', $value), '/');
        if (\Illuminate\Support\Facades\Storage::disk('public')->exists($cleanPublic)) {
            return $baseUrl . '/storage/' . $cleanPublic;
        }

        return $baseUrl . '/api/anggota/' . $this->id_anggota . '/foto-ktp';
    }

    /**
     * Cache static untuk target Simpanan Pokok agar tidak query berulang.
     */
    protected static ?float $cachedTargetSp = null;
    protected static ?array $cachedLevelRules = null;

    public static function clearLevelRulesCache(): void
    {
        self::$cachedTargetSp = null;
        self::$cachedLevelRules = null;
    }

    /**
     * Cache objek sementara untuk kalkulasi Simpanan Pokok (bukan kolom database).
     */
    public ?float $calculatedTotalSp = null;

    public function setTotalSpKalkulasiAttribute($value): void
    {
        $this->calculatedTotalSp = $value !== null ? (float) $value : null;
    }

    public function getTotalSpKalkulasiAttribute(): ?float
    {
        return $this->calculatedTotalSp;
    }

    /**
     * Total Simpanan Pokok yang sah (terverifikasi / diterima).
     * Murni hanya dari transaksi simpanan POKOK.
     */
    public function getTotalSimpananPokokAttribute(): float
    {
        if ($this->calculatedTotalSp !== null) {
            return $this->calculatedTotalSp;
        }

        $setor = (float) $this->transaksiSimpanan()
            ->whereHas('simpanan.jenisSimpanan', function ($query) {
                $query->where('kode', 'POKOK');
            })
            ->where('jenis_transaksi', 'setor')
            ->whereIn('status', ['diterima', 'confirmed', 'terverifikasi'])
            ->sum('nominal');

        $tarik = (float) $this->transaksiSimpanan()
            ->whereHas('simpanan.jenisSimpanan', function ($query) {
                $query->where('kode', 'POKOK');
            })
            ->where('jenis_transaksi', 'tarik')
            ->whereIn('status', ['diterima', 'confirmed', 'terverifikasi'])
            ->sum('nominal');

        $total = max(0.0, $setor - $tarik);
        $this->calculatedTotalSp = $total;
        return $total;
    }

    /**
     * Level akses dinamis berdasarkan akumulasi Simpanan Pokok & aturan dinamis dari database:
     * Membaca pengaturan dinamis dari tabel pengaturan_sistem (kunci: 'aturan_level_simpanan').
     * Fallback default jika belum tersetting:
     * - Level 0: SP < 100.000 (Terkunci / Pending)
     * - Level 1: SP >= 100.000 & < 50% target (Aktif Dasar, Simpanan Wajib terbuka, Pinjaman terkunci)
     * - Level 2: SP >= 50% target & < 100% target (Aktif Menengah, Pinjaman terbuka)
     * - Level 3: SP >= 100% target (Full Access, Hak Penuh Koperasi & SHU)
     */
    public function getLevelAksesAttribute(): int
    {
        $sp = (float) $this->total_simpanan_pokok;

        if (self::$cachedLevelRules === null) {
            $rawJson = \Illuminate\Support\Facades\DB::table('pengaturan_sistem')
                ->where('kunci_pengaturan', 'aturan_level_simpanan')
                ->value('nilai_pengaturan');

            if ($rawJson) {
                $decoded = json_decode($rawJson, true);
                if (is_array($decoded) && !empty($decoded)) {
                    // Urutkan descending berdasarkan batas_simpanan_pokok
                    usort($decoded, function ($a, $b) {
                        return ((float) ($b['batas_simpanan_pokok'] ?? 0)) <=> ((float) ($a['batas_simpanan_pokok'] ?? 0));
                    });
                    self::$cachedLevelRules = $decoded;
                }
            }

            if (self::$cachedLevelRules === null) {
                self::$cachedLevelRules = [];
            }
        }

        if (!empty(self::$cachedLevelRules)) {
            foreach (self::$cachedLevelRules as $rule) {
                $threshold = (float) ($rule['batas_simpanan_pokok'] ?? 0);
                if ($sp >= $threshold) {
                    return (int) ($rule['level'] ?? 0);
                }
            }
            return 0;
        }

        if (self::$cachedTargetSp === null) {
            $val = (float) (\App\Models\Simpanan\JenisSimpanan::where('kode', 'POKOK')->value('nominal_standar') ?? 1000000);
            self::$cachedTargetSp = $val > 0 ? $val : 1000000.0;
        }
        $targetSp = self::$cachedTargetSp;

        if ($sp >= $targetSp) {
            return 3;
        }
        if ($sp >= ($targetSp * 0.5)) {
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
            ->latestOfMany('id_transaksi_simpanan');
    }

}
