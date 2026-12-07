<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterDeviceRequest;
use App\Models\PanelDevice;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class PushDeviceController extends Controller
{
    public function store(RegisterDeviceRequest $request): JsonResponse
    {
        abort_unless(config('admin_task_board.push_enabled'), 503, 'اعلان دستگاه هنوز تنظیم نشده است.');
        $key = $request->cookie('panel_push_browser') ?? Str::random(64);
        $device = PanelDevice::updateOrCreate(['token_hash' => hash('sha256', $request->validated('token'))], [
            ...$request->validated(),
            'user_id' => $request->user()->id,
            'browser_hash' => hash('sha256', $key),
        ]);

        return response()->json(['id' => $device->id])->cookie(
            'panel_push_browser', $key, 60 * 24 * 180, '/', null, config('session.secure'), true, false, 'lax',
        );
    }
}
