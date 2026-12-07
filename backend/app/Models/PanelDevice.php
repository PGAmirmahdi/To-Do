<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PanelDevice extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = ['user_id', 'label', 'token', 'token_hash', 'browser_hash'];

    protected $hidden = ['token', 'token_hash', 'browser_hash'];

    protected function casts(): array
    {
        return ['token' => 'encrypted'];
    }
}
