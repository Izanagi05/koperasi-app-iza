<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CMSContent extends Model
{
    use HasFactory;
     protected $table = 'c_m_s_contents';

    protected $fillable = [
        'section_key',
        'content_payload',
    ];

    protected $casts = [
        'content_payload' => 'array',
    ];
}
