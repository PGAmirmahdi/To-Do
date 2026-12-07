<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AdminTaskBox extends Model
{
    use HasFactory;

    protected $table = 'admin_task_boxes';

    protected $fillable = [
        'board_id',
        'title',
        'sort_order',
        'created_by',
    ];

    public function board(): BelongsTo
    {
        return $this->belongsTo(AdminTaskBoard::class, 'board_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'admin_task_box_members', 'box_id', 'user_id')
            ->withTimestamps();
    }

    public function cards(): HasMany
    {
        return $this->hasMany(AdminTaskCard::class, 'box_id')->orderBy('sort_order')->orderBy('id');
    }
}
