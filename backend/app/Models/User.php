<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasFactory, HasRoles, Notifiable;

    public const AVATAR_COUNT = 25;

    protected string $guard_name = 'web';

    protected $fillable = ['name', 'email', 'phone', 'password', 'active', 'avatar_index'];

    protected $hidden = ['password', 'remember_token', 'google_subject'];

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            $user->avatar_index ??= random_int(1, self::AVATAR_COUNT);
        });
    }

    protected function casts(): array
    {
        return ['email_verified_at' => 'datetime', 'password' => 'hashed', 'active' => 'boolean', 'avatar_index' => 'integer'];
    }
}
