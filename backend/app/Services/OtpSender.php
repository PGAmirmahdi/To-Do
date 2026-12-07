<?php

namespace App\Services;

use GuzzleHttp\TransferStats;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;

class OtpSender
{
    public function send(string $phone, string $code, string $name = '', string $purpose = PhoneChallenges::LOGIN): void
    {
        if (app()->isLocal() && config('panel.local_otp')) {
            return;
        }

        $settings = config('panel.sms');
        if ($settings['driver'] === 'log' && app()->environment('testing')) {
            Log::build([
                'driver' => 'single',
                'path' => storage_path('logs/panel-otp.log'),
                'permission' => 0600,
            ])->info('Local panel OTP', ['code' => $code]);

            return;
        }

        $reset = $purpose === PhoneChallenges::RECOVERY && ! empty($settings['reset_pattern']);
        $pattern = $reset ? $settings['reset_pattern'] : $settings['pattern'];
        $withName = $reset ? ($settings['reset_pattern_with_name'] ?? false) : ($settings['pattern_with_name'] ?? false);
        $firstName = preg_split('/[\s;]+/u', trim($name), 2)[0] ?: 'همراه';
        $arguments = $withName ? [$firstName, $code] : [$code];
        $reference = null;
        $providerStatus = null;
        $transfer = null;

        try {
            $client = Http::connectTimeout(4)->timeout(15)->withoutRedirecting()->withOptions([
                'on_stats' => function (TransferStats $stats) use (&$transfer): void {
                    $transfer = $stats;
                },
            ]);
            if ($settings['console_url']) {
                $url = $settings['console_url'];
                if (! preg_match('~^https://console\.melipayamak\.com/api/send/(?:simple|shared)/[A-Za-z0-9_-]+$~D', $url)) {
                    throw $this->unavailable();
                }
                $shared = str_contains($url, '/shared/');
                if ($shared && ! $pattern) {
                    throw $this->unavailable();
                }
                $payload = $shared
                    ? ['to' => $phone, 'bodyId' => (int) $pattern, 'args' => $arguments]
                    : ['to' => $phone, 'from' => $settings['sender'], 'text' => $this->message($code, $purpose)];
                $response = $client->post($url, $payload);
                $reference = $response->json('recId');
                $accepted = (int) $reference > 0;
            } else {
                if (! $settings['username'] || ! $settings['password'] || (! $pattern && ! $settings['sender'])) {
                    throw $this->unavailable();
                }
                $payload = ['username' => $settings['username'], 'password' => $settings['password'], 'to' => $phone];
                $operation = $pattern ? 'BaseServiceNumber' : 'SendSMS';
                $payload += $pattern
                    ? ['bodyId' => $pattern, 'text' => implode(';', $arguments)]
                    : ['from' => $settings['sender'], 'text' => $this->message($code, $purpose), 'isFlash' => 'false'];
                $response = $client->asForm()->post('https://rest.payamak-panel.com/api/SendSMS/'.$operation, $payload);
                $providerStatus = $response->json('RetStatus');
                $reference = $response->json('Value');
                $accepted = (int) $providerStatus === 1 && (int) $reference > 0;
            }
        } catch (ConnectionException) {
            $status = (int) $transfer?->getHandlerStat('http_code');
            if ($transfer?->getHandlerErrorData() === CURLE_OPERATION_TIMEDOUT
                && $transfer->getHandlerStat('size_upload') > 0
                && ($status === 0 || ($status >= 200 && $status < 300))) {
                // The provider may already have sent the SMS. Keep the code usable without resending.
                Log::warning('MeliPayamak response timed out after submitting OTP', ['purpose' => $purpose]);

                return;
            }

            Log::warning('MeliPayamak connection failed', ['purpose' => $purpose]);

            throw $this->unavailable();
        }

        if (! $response->successful() || ! $accepted) {
            Log::warning('MeliPayamak rejected OTP', [
                'purpose' => $purpose, 'http_status' => $response->status(),
                'provider_status' => is_numeric($providerStatus) ? (int) $providerStatus : null,
                'provider_value' => is_numeric($reference) ? (string) $reference : null,
            ]);

            throw $this->unavailable();
        }

        Log::info('MeliPayamak accepted OTP', ['purpose' => $purpose, 'reference' => (string) $reference]);
    }

    private function message(string $code, string $purpose): string
    {
        return $purpose === PhoneChallenges::RECOVERY
            ? "کد تأیید تغییر رمز پنل مدیریت وظایف: {$code}"
            : "کد ورود به پنل مدیریت وظایف: {$code}";
    }

    private function unavailable(): ServiceUnavailableHttpException
    {
        return new ServiceUnavailableHttpException(null, 'ارسال پیامک در دسترس نیست. کمی بعد دوباره تلاش کنید.');
    }
}
