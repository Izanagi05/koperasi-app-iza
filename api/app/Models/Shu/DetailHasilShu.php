<?php

namespace App\Models\Shu;

use App\Models\Shu\HasilShuPenerima;
use App\Models\Shu\KomponenSkemaShu;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class DetailHasilShu extends Model
{
    protected $table = 'detail_hasil_shu';
    protected $primaryKey = 'id_detail_hasil';
    public $timestamps = false;

    protected $fillable = [
        'id_hasil_shu',
        'id_komponen',
        'nilai_basis_penerima',
        'total_basis_komponen',
        'nominal_shu'
    ];

    protected $casts = [
        'nilai_basis_penerima' => 'decimal:2',
        'total_basis_komponen' => 'decimal:2',
        'nominal_shu' => 'decimal:2',
    ];

    // Relationships

    public function hasilShu(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\HasilShuPenerima::class, 'id_hasil_shu', 'id_hasil_shu');
    }

    public function komponen(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Shu\KomponenSkemaShu::class, 'id_komponen', 'id_komponen');
    }
}
