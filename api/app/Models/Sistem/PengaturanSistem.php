<?php

namespace App\Models\Sistem;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PengaturanSistem extends Model
{
    protected $table = 'pengaturan_sistem';
    protected $primaryKey = 'id_pengaturan';

    protected $fillable = [
        'kunci_pengaturan',
        'nilai_pengaturan',
        'tipe_nilai',
        'deskripsi',
        'diperbarui_oleh'
    ];

    // Relationships

    public function diperbaruiOleh(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'diperbarui_oleh', 'id');
    }
}
