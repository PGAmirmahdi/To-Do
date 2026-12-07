<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AuthService;
use App\Services\GoogleOAuth;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class GoogleOAuthController extends Controller
{
    public function __construct(private GoogleOAuth $oauth, private AuthService $auth) {}

    public function start(Request $request): JsonResponse
    {
        $request->validate(['remember' => ['sometimes', 'boolean']]);

        return response()->json(['url' => $this->oauth->start($request, $request->boolean('remember'), null)]);
    }

    public function link(Request $request): JsonResponse
    {
        return response()->json(['url' => $this->oauth->start($request, false, $request->user()->id)]);
    }

    public function callback(Request $request): RedirectResponse
    {
        $frontend = rtrim(config('panel.frontend_url'), '/');
        $state = $request->query('state');
        $code = $request->query('code');
        if (! is_string($state) || strlen($state) !== 64 || ! is_string($code) || strlen($code) > 4096 || $code === '') {
            return redirect()->away($frontend.'/login?oauth=failed');
        }

        try {
            [$user, $remember, $link] = $this->oauth->finish($request, $state, $code);
            if (! $link) {
                $this->auth->login($request, $user, $remember);
            }

            return redirect()->away($frontend.'/dashboard');
        } catch (HttpExceptionInterface|ConnectionException|ModelNotFoundException) {
            return redirect()->away($frontend.'/login?oauth=failed');
        }
    }
}
