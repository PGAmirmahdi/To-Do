<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminTaskCardDecision extends Model
{
    use HasFactory;

    protected $table = 'admin_task_card_decisions';

    protected $fillable = [
        'card_id',
        'user_id',
        'decision',
    ];

    public function card(): BelongsTo
    {
        return $this->belongsTo(AdminTaskCard::class, 'card_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
