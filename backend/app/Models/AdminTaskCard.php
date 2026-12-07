<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AdminTaskCard extends Model
{
    use HasFactory;

    protected $table = 'admin_task_cards';

    protected $fillable = [
        'box_id',
        'title',
        'description',
        'status',
        'sort_order',
        'created_by',
        'decided_by',
        'decision_type',
        'decided_at',
        'archived_at',
        'archived_by',
    ];

    protected $casts = ['decision_note' => 'array', 'decided_at' => 'datetime', 'archived_at' => 'datetime'];

    public function box(): BelongsTo
    {
        return $this->belongsTo(AdminTaskBox::class, 'box_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function decidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    public function archivedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'archived_by');
    }

    public function assignees(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'admin_task_card_assignees', 'card_id', 'user_id')
            ->withTimestamps();
    }

    public function decisions(): HasMany
    {
        return $this->hasMany(AdminTaskCardDecision::class, 'card_id')->latest('id');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(AdminTaskCardAttachment::class, 'card_id')->oldest('id');
    }
}
