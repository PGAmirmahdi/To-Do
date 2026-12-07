<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GoogleOAuth
{
    public function start(Request $request, bool $remember, ?int $linkUserId): string
    {
        $config = $this->credentials();
        $state = Str::random(64);
        $verifier = Str::random(64);
        $request->session()->put('google_oauth', [
            'state' => $state, 'verifier' => $verifier, 'remember' => $remember,
            'expires_at' => now()->addMinutes(10)->timestamp, 'link_user_id' => $linkUserId,
        ]);

        return 'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => $config['client_id'], 'redirect_uri' => $config['redirect_uri'],
            'response_type' => 'code', 'scope' => 'openid email', 'prompt' => 'select_account',
            'state' => $state, 'code_challenge_method' => 'S256',
            'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '='),
        ], '', '&', PHP_QUERY_RFC3986);
    }

    public function finish(Request $request, string $state, string $code): array
    {
        $context = $request->session()->pull('google_oauth');
        abort_unless(is_array($context) && $context['expires_at'] >= now()->timestamp
            && hash_equals($context['state'], $state), 419, 'درخواست ورود منقضی شده است.');

        $config = $this->credentials();
        $client = Http::acceptJson()->connectTimeout(4)->timeout(8)->withoutRedirecting();
        $token = (clone $client)->asForm()->post('https://oauth2.googleapis.com/token', $config + [
            'code' => $code, 'grant_type' => 'authorization_code', 'code_verifier' => $context['verifier'],
        ]);
        $accessToken = $token->json('access_token');
        abort_unless($token->successful() && is_string($accessToken) && $accessToken !== '', 422);
        $profile = $client->withToken($accessToken)->get('https://openidconnect.googleapis.com/v1/userinfo');
        $subject = $profile->json('sub');
        abort_unless($profile->successful() && is_string($subject) && $subject !== '' && strlen($subject) <= 255, 422);
        $identity = hash('sha256', $subject);

        $user = DB::transaction(function () use ($request, $context, $identity, $profile): User {
            $linked = User::where('google_subject', $identity)->lockForUpdate()->first();
            if ($context['link_user_id'] !== null) {
                abort_unless($request->user()?->id === $context['link_user_id']
                    && (! $linked || $linked->id === $context['link_user_id']), 403);
                $user = User::where('active', true)->lockForUpdate()->findOrFail($context['link_user_id']);
            } elseif ($linked) {
                $user = $linked;
            } else {
                $email = $profile->json('email');
                $hostedDomain = $profile->json('hd');
                abort_unless($profile->json('email_verified') === true && is_string($email)
                    && (str_ends_with(strtolower($email), '@gmail.com') || filled($hostedDomain)), 403);
                $user = User::where('active', true)->where('email', mb_strtolower($email))->lockForUpdate()->firstOrFail();
                abort_if($user->google_subject !== null, 403);
            }
            abort_unless($user->active, 403);
            $user->forceFill(['google_subject' => $identity])->save();

            return $user;
        });

        return [$user, $context['remember'], $context['link_user_id'] !== null];
    }

    private function credentials(): array
    {
        $config = config('panel.google');
        abort_unless(filled($config['client_id']) && filled($config['client_secret']) && filled($config['redirect_uri']),
            503, 'ورود با گوگل هنوز تنظیم نشده است.');

        return $config;
    }
}
