<?php

namespace App\Models\Aset;

use App\Models\Aset\PenyusutanAset;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class InventarisAset extends Model
{
    protected $table = 'inventaris_aset';
    protected $primaryKey = 'id_aset';

    protected $fillable = [
        'kode_aset',
        'nama_aset',
        'tanggal_perolehan',
        'jumlah_unit',
        'harga_satuan',
        'nilai_perolehan',
        'umur_manfaat_tahun',
        'akumulasi_penyusutan_awal',
        'status'
    ];

    protected $casts = [
        'tanggal_perolehan' => 'date',
        'jumlah_unit' => 'integer',
        'harga_satuan' => 'decimal:2',
        'nilai_perolehan' => 'decimal:2',
        'umur_manfaat_tahun' => 'integer',
        'akumulasi_penyusutan_awal' => 'decimal:2',
    ];

    // Relationships

    public function penyusutan(): HasMany
    {
        return $this->hasMany(\App\Models\Aset\PenyusutanAset::class, 'id_aset', 'id_aset');
    }
}
