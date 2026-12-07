<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AdminTaskBoard extends Model
{
    use HasFactory;

    protected $table = 'admin_task_boards';

    protected $fillable = [
        'title',
        'slug',
        'created_by',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function boxes(): HasMany
    {
        return $this->hasMany(AdminTaskBox::class, 'board_id')->orderBy('sort_order')->orderBy('id');
    }
}
