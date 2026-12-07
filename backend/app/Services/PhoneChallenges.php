<?php

namespace App\Services;

use App\Models\User;
use Closure;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class PhoneChallenges
{
    public const LOGIN = 'login';

    public const PUSH_LOGIN = 'push-login';

    public const RECOVERY = 'recovery';

    public function __construct(private OtpSender $sender) {}

    public function send(User $user, string $purpose): void
    {
        $this->issue($user, $purpose, fn (string $code) => $this->sender->send($user->phone, $code, $user->name, $purpose));
    }

    public function sendPush(User $user, string $binding, Closure $deliver): void
    {
        $this->issue($user, self::PUSH_LOGIN, $deliver, $binding);
    }

    private function issue(User $user, string $purpose, Closure $deliver, ?string $binding = null): void
    {
        $this->forUser($user, function () use ($user, $purpose, $deliver, $binding): void {
            $key = $this->key($user, $purpose);
            $push = $purpose === self::PUSH_LOGIN;
            $sent = RateLimiter::attempt($this->key($user, $push ? 'push-send' : 'send'), 1, function () use ($user, $purpose, $key, $deliver, $binding, $push): bool {
                $code = ! $push && app()->isLocal() && config('panel.local_otp') ? '123456' : (string) random_int(100000, 999999);
                $deliver($code);
                Cache::put($key, $this->digest($key, $this->boundCode($code, $binding)), now()->addMinutes($push ? 2 : 5));
                RateLimiter::clear($key.':attempts');
                if ($purpose === self::RECOVERY) {
                    Cache::forget($this->key($user, 'grant'));
                }

                return true;
            }, 60);
            abort_unless($sent, 429, 'برای ارسال دوباره کمی صبر کنید.');
        });
    }

    public function verify(?User $user, string $purpose, string $code, Closure $afterVerification, ?string $binding = null): mixed
    {
        if (! $user) {
            throw $this->invalidCode();
        }

        return $this->forUser($user, function () use ($user, $purpose, $code, $afterVerification, $binding) {
            $key = $this->key($user, $purpose);
            $result = RateLimiter::attempt($key.':attempts', 5, function () use ($key, $code, $afterVerification, $binding) {
                $expected = Cache::get($key);
                if (! is_string($expected) || ! hash_equals($expected, $this->digest($key, $this->boundCode($code, $binding)))) {
                    return false;
                }

                $result = $afterVerification();
                Cache::forget($key);

                return $result;
            }, 300);
            if (! $result) {
                throw $this->invalidCode();
            }

            return $result;
        });
    }

    public function grant(User $user): string
    {
        $key = $this->key($user, 'grant');
        $token = bin2hex(random_bytes(32));
        Cache::put($key, $this->digest($key, $token), now()->addMinutes(5));

        return $token;
    }

    public function useGrant(?User $user, string $token, Closure $reset): void
    {
        $invalid = fn () => ValidationException::withMessages(['reset_token' => 'مجوز تغییر رمز معتبر نیست یا منقضی شده است. دوباره کد بگیرید.']);
        if (! $user) {
            throw $invalid();
        }

        $this->forUser($user, function () use ($user, $token, $reset, $invalid): void {
            $key = $this->key($user, 'grant');
            $expected = Cache::get($key);
            if (! is_string($expected) || ! hash_equals($expected, $this->digest($key, $token))) {
                throw $invalid();
            }

            $reset();
            Cache::forget($key);
            Cache::forget($this->key($user, self::LOGIN));
            Cache::forget($this->key($user, self::PUSH_LOGIN));
            RateLimiter::clear($this->key($user, 'password-login'));
        });
    }

    public function verifyPassword(?User $user, string $password, Closure $login): mixed
    {
        $invalid = fn () => ValidationException::withMessages(['password' => 'شناسه یا رمز عبور درست نیست.']);
        if (! $user) {
            throw $invalid();
        }

        return $this->forUser($user, function () use ($user, $password, $login, $invalid) {
            $attempts = $this->key($user, 'password-login');
            $result = RateLimiter::attempt($attempts, 5, function () use ($user, $password, $login) {
                $hash = $user->refresh()->password;
                if (! $hash || ! Hash::check($password, $hash)) {
                    return false;
                }

                return $login();
            }, 300);
            if (! $result) {
                throw $invalid();
            }
            RateLimiter::clear($attempts);

            return $result;
        });
    }

    private function forUser(User $user, Closure $callback): mixed
    {
        try {
            return Cache::lock($this->key($user, 'lock'), 20)->block(2, $callback);
        } catch (LockTimeoutException) {
            abort(429, 'درخواست دیگری در حال پردازش است. کمی بعد دوباره تلاش کنید.');
        }
    }

    private function invalidCode(): ValidationException
    {
        return ValidationException::withMessages(['code' => 'کد تأیید معتبر نیست یا منقضی شده است.']);
    }

    private function key(User $user, string $purpose): string
    {
        $key = 'panel-auth:'.$user->getKey().':'.$purpose;

        return in_array($purpose, [self::LOGIN, self::RECOVERY, 'grant'], true)
            ? $key.':'.$user->phone
            : $key;
    }

    private function digest(string $key, string $value): string
    {
        return hash_hmac('sha256', $key.':'.$value, config('app.key'));
    }

    private function boundCode(string $code, ?string $binding): string
    {
        return $binding === null ? $code : $binding.':'.$code;
    }
}
