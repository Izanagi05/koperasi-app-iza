<?php

namespace App\Models\Sistem;

use App\Models\Sistem\Peran;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class LogAudit extends Model
{
    protected $table = 'log_audit';
    protected $primaryKey = 'id_log_audit';

    protected $fillable = [
        'id_pengguna',
        'id_peran',
        'aksi',
        'modul',
        'nama_tabel',
        'id_data',
        'deskripsi',
        'data_sebelumnya',
        'data_sesudahnya',
        'alamat_ip',
        'agen_pengguna'
    ];

    protected $casts = [
        'data_sebelumnya' => 'array',
        'data_sesudahnya' => 'array',
    ];

    // Relationships

    public function pengguna(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'id_pengguna', 'id');
    }

    public function peran(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Sistem\Peran::class, 'id_peran', 'id_peran');
    }
}
