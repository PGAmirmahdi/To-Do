<?php

namespace App\Services;

use App\Models\PanelDevice;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function __construct(private PhoneChallenges $challenges) {}

    public function byPhone(string $phone): ?User
    {
        return User::where('active', true)->where('phone', $phone)->first();
    }

    public function password(string $identifier, string $password): User
    {
        $user = User::where('active', true)
            ->when(str_contains($identifier, '@'),
                fn ($query) => $query->where('email', mb_strtolower($identifier)),
                fn ($query) => $query->where('phone', self::normalizePhone($identifier)))
            ->first();

        return $this->challenges->verifyPassword($user, $password, fn () => $user);
    }

    public function send(string $phone, string $purpose): void
    {
        $user = $this->byPhone($phone);
        if ($user) {
            $this->challenges->send($user, $purpose);
        }
    }

    public function verify(string $phone, string $code): User
    {
        $user = $this->byPhone($phone);

        return $this->challenges->verify($user, PhoneChallenges::LOGIN, $code, fn () => $user);
    }

    public function recoveryGrant(string $phone, string $code): string
    {
        $user = $this->byPhone($phone);

        return $this->challenges->verify($user, PhoneChallenges::RECOVERY, $code, fn () => $this->challenges->grant($user));
    }

    public function reset(string $phone, string $token, string $password): void
    {
        $user = $this->byPhone($phone);
        $this->challenges->useGrant($user, $token, function () use ($user, $password): void {
            DB::transaction(function () use ($user, $password): void {
                $user->forceFill(['password' => Hash::make($password), 'remember_token' => null])->save();
                DB::table(config('session.table'))->where('user_id', $user->id)->delete();
                PanelDevice::where('user_id', $user->id)->delete();
            });
        });
    }

    public function login(Request $request, User $user, bool $remember): array
    {
        abort_unless($user->active, 403, 'این حساب غیرفعال است.');
        Auth::guard('web')->setRememberDuration(60 * 24 * 30)->login($user, $remember);
        $request->session()->regenerate();

        return self::account($user);
    }

    public static function account(User $user): array
    {
        return [
            'id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'phone' => $user->phone,
            'avatar_index' => $user->avatar_index,
            'roles' => $user->getRoleNames()->values(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'google_linked' => $user->google_subject !== null,
        ];
    }

    public static function normalizePhone(string $value): string
    {
        $value = strtr($value, array_combine(
            mb_str_split('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'),
            str_split('01234567890123456789'),
        ));
        $value = preg_replace('/[\s-]/u', '', $value);

        return preg_replace('/^(?:\+98|0098|98)(?=9[0-9]{9}$)/D', '0', $value);
    }

    public function trustedPushUser(Request $request, string $phone): User
    {
        abort_unless(config('admin_task_board.push_enabled'), 503, 'ورود با اعلان در حال حاضر در دسترس نیست.');
        $cookie = $request->cookie('panel_push_browser');
        $user = $this->byPhone($phone);
        if (! $user || ! is_string($cookie) || ! PanelDevice::where('user_id', $user->id)->where('browser_hash', hash('sha256', $cookie))->exists()) {
            throw ValidationException::withMessages(['phone' => 'برای ورود با اعلان، ابتدا اعلان را در همین مرورگر فعال کنید.']);
        }

        return $user;
    }
}
