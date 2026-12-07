<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\PasswordLoginRequest;
use App\Http\Requests\Auth\PasswordResetRequest;
use App\Http\Requests\Auth\PhoneRequest;
use App\Http\Requests\Auth\PushChallengeRequest;
use App\Http\Requests\Auth\VerifyCodeRequest;
use App\Http\Requests\Auth\VerifyPushRequest;
use App\Models\PanelDevice;
use App\Services\AuthService;
use App\Services\PhoneChallenges;
use App\Services\PushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class AuthController extends Controller
{
    public function __construct(private AuthService $auth, private PhoneChallenges $challenges) {}

    public function identify(PhoneRequest $request): Response
    {
        return response()->noContent();
    }

    public function password(PasswordLoginRequest $request): JsonResponse
    {
        $user = $this->auth->password($request->validated('identifier'), $request->validated('password'));

        return response()->json($this->auth->login($request, $user, $request->boolean('remember')));
    }

    public function send(PhoneRequest $request): JsonResponse
    {
        $this->auth->send($request->validated('phone'), PhoneChallenges::LOGIN);

        return response()->json(['retry_after' => 60]);
    }

    public function verify(VerifyCodeRequest $request): JsonResponse
    {
        $user = $this->auth->verify($request->validated('phone'), $request->validated('code'));

        return response()->json($this->auth->login($request, $user, $request->boolean('remember')));
    }

    public function recoverySend(PhoneRequest $request): JsonResponse
    {
        $this->auth->send($request->validated('phone'), PhoneChallenges::RECOVERY);

        return response()->json(['retry_after' => 60]);
    }

    public function recoveryVerify(VerifyCodeRequest $request): JsonResponse
    {
        return response()->json(['reset_token' => $this->auth->recoveryGrant($request->validated('phone'), $request->validated('code'))]);
    }

    public function recoveryReset(PasswordResetRequest $request): Response
    {
        $this->auth->reset($request->validated('phone'), $request->validated('reset_token'), $request->validated('password'));

        return response()->noContent();
    }

    public function devices(PhoneRequest $request): JsonResponse
    {
        $user = $this->auth->trustedPushUser($request, $request->validated('phone'));

        return response()->json(['devices' => PanelDevice::where('user_id', $user->id)->latest('updated_at')
            ->limit(30)->get(['id', 'label', 'updated_at'])]);
    }

    public function pushSend(PushChallengeRequest $request, PushService $push): JsonResponse
    {
        $user = $this->auth->trustedPushUser($request, $request->validated('phone'));
        $device = PanelDevice::where('user_id', $user->id)->findOrFail($request->validated('device_id'));
        $binding = $request->session()->getId().':'.$device->id;
        $this->challenges->sendPush($user, $binding, function (string $code) use ($push, $device): void {
            try {
                $push->send($device, 'کد ورود به پنل وظایف', 'کد ورود شما: '.$code);
            } catch (\Throwable $exception) {
                Log::warning('Push sign-in delivery failed', ['error' => $exception::class]);
                abort(502, 'ارسال اعلان انجام نشد. از پیامک یا رمز عبور استفاده کنید.');
            }
        });

        return response()->json(['retry_after' => 60]);
    }

    public function pushVerify(VerifyPushRequest $request): JsonResponse
    {
        $user = $this->auth->trustedPushUser($request, $request->validated('phone'));
        $device = PanelDevice::where('user_id', $user->id)->findOrFail($request->validated('device_id'));
        $this->challenges->verify($user, PhoneChallenges::PUSH_LOGIN, $request->validated('code'), fn () => true, $request->session()->getId().':'.$device->id);

        return response()->json($this->auth->login($request, $user, $request->boolean('remember')));
    }

    public function account(Request $request): JsonResponse
    {
        return response()->json(AuthService::account($request->user()))->header('Cache-Control', 'private, no-store');
    }

    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
