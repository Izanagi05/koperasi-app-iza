<?php

namespace App\Models\Shu;

use App\Models\Keanggotaan\Anggota;
use App\Models\Shu\DetailHasilShu;
use App\Models\Shu\PembayaranShu;
use App\Models\Shu\PeriodeShu;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class HasilShuPenerima extends Model
{
    protected $table = 'hasil_shu_penerima';
    protected $primaryKey = 'id_hasil_shu';

    protected $fillable = [
        'id_periode_shu',
        'id_anggota',
        'id_pengguna',
        'jenis_penerima',
        'nama_penerima_snapshot',
        'nominal_shu_bruto',
        'potongan_pajak',
        'potongan_lain',
        'nominal_shu_bersih',
        'total_dibayar',
        'status_pembayaran'
    ];

    protected $casts = [
        'nominal_shu_bruto' => 'decimal:2',
        'potongan_pajak' => 'decimal:2',
        'potongan_lain' => 'decimal:2',
        'nominal_shu_bersih' => 'decimal:2',
        'total_dibayar' => 'decimal:2',
    ];

    protected $appends = [
        'id',
        'calculationId',
        'recipientType',
        'memberId',
        'userId',
        'nameSnapshot',
        'basicSavingsSnapshot',
        'mandatorySavingsSnapshot',
        'totalSavingsSnapshot',
        'remainingDebtSnapshot',
        'loanServiceSnapshot',
        'purchasesSnapshot',
        'trainingSnapshot',
        'grossShu',
        'totalDeductions',
        'netShu',
        'paymentStatus',
    ];

    protected function resolveBasisByMethod(string $method): float
    {
        $details = $this->relationLoaded('detail') ? $this->detail : $this->detail()->with('komponen')->get();
        $target = match (strtolower($method)) {
            'simpanan' => 'SAVINGS',
            'jasa_pinjaman' => 'LOAN_SERVICE',
            'belanja' => 'PURCHASES',
            default => strtoupper($method),
        };
        foreach ($details as $d) {
            $distMethod = strtoupper((string) ($d->komponen?->distribution_method ?? ''));
            if ($distMethod === $target) {
                return (float) $d->nilai_basis_penerima;
            }
        }
        return 0.0;
    }

    public function getBasicSavingsSnapshotAttribute(): float
    {
        $totalSavings = $this->resolveBasisByMethod('simpanan');
        return $totalSavings > 0 ? min(1000000.0, $totalSavings) : 0.0;
    }

    public function getMandatorySavingsSnapshotAttribute(): float
    {
        $totalSavings = $this->resolveBasisByMethod('simpanan');
        return max(0.0, $totalSavings - $this->getBasicSavingsSnapshotAttribute());
    }

    public function getTotalSavingsSnapshotAttribute(): float
    {
        return $this->resolveBasisByMethod('simpanan');
    }

    public function getRemainingDebtSnapshotAttribute(): float
    {
        if (!$this->id_anggota) {
            return 0.0;
        }
        return (float) \Illuminate\Support\Facades\DB::table('pinjaman')
            ->where('id_anggota', $this->id_anggota)
            ->whereIn('status', ['aktif', 'macet'])
            ->sum('sisa_pinjaman');
    }

    public function getLoanServiceSnapshotAttribute(): float
    {
        return $this->resolveBasisByMethod('jasa_pinjaman');
    }

    public function getPurchasesSnapshotAttribute(): float
    {
        return $this->resolveBasisByMethod('belanja');
    }

    public function getTrainingSnapshotAttribute(): float
    {
        return 0.0;
    }

    public function getIdAttribute(): string
    {
        return (string) ($this->attributes['id_hasil_shu'] ?? '');
    }

    public function getCalculationIdAttribute(): string
    {
        return (string) ($this->attributes['id_periode_shu'] ?? '');
    }

    public function getRecipientTypeAttribute(): string
    {
        $map = [
            'anggota' => 'MEMBER',
            'pengurus' => 'MANAGEMENT',
            'pengawas' => 'SUPERVISOR',
            'karyawan' => 'EMPLOYEE',
            'dana' => 'FUND',
        ];
        $val = strtolower($this->attributes['jenis_penerima'] ?? '');
        return $map[$val] ?? strtoupper($val);
    }

    public function getMemberIdAttribute(): ?string
    {
        return isset($this->attributes['id_anggota']) ? (string) $this->attributes['id_anggota'] : null;
    }

    public function getUserIdAttribute(): ?string
    {
        return isset($this->attributes['id_pengguna']) ? (string) $this->attributes['id_pengguna'] : null;
    }

    public function getNameSnapshotAttribute(): string
    {
        return (string) ($this->attributes['nama_penerima_snapshot'] ?? '');
    }

    public function getGrossShuAttribute(): float
    {
        return (float) ($this->attributes['nominal_shu_bruto'] ?? 0);
    }

    public function getTotalDeductionsAttribute(): float
    {
        return (float) (($this->attributes['potongan_pajak'] ?? 0) + ($this->attributes['potongan_lain'] ?? 0));
    }

    public function getNetShuAttribute(): float
    {
        return (float) ($this->attributes['nominal_shu_bersih'] ?? 0);
    }

    public function getPaymentStatusAttribute(): string
    {
        $status = strtolower($this->attributes['status_pembayaran'] ?? '');
        if ($status === 'lunas') return 'PAID';
        if ($status === 'sebagian') return 'PARTIALLY_PAID';
        return 'UNPAID';
    }

    // Relationships

    public function periode(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\PeriodeShu::class, 'id_periode_shu', 'id_periode_shu');
    }

    public function anggota(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Keanggotaan\Anggota::class, 'id_anggota', 'id_anggota');
    }

    public function pengguna(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'id_pengguna', 'id');
    }

    public function detail(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\DetailHasilShu::class, 'id_hasil_shu', 'id_hasil_shu');
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(\App\Models\Shu\PembayaranShu::class, 'id_hasil_shu', 'id_hasil_shu');
    }
}
