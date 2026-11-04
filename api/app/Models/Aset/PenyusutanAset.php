<?php

namespace App\Models\Aset;

use App\Models\Aset\InventarisAset;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PenyusutanAset extends Model
{
    protected $table = 'penyusutan_aset';
    protected $primaryKey = 'id_penyusutan_aset';

    protected $fillable = [
        'id_aset',
        'tahun_buku',
        'beban_penyusutan',
        'akumulasi_akhir',
        'nilai_buku_akhir'
    ];

    protected $casts = [
        'tahun_buku' => 'integer',
        'beban_penyusutan' => 'decimal:2',
        'akumulasi_akhir' => 'decimal:2',
        'nilai_buku_akhir' => 'decimal:2',
    ];

    // Relationships

    public function aset(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Aset\InventarisAset::class, 'id_aset', 'id_aset');
    }
}
