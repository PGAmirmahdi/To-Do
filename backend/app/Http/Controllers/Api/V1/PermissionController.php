<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Access\PermissionRequest;
use App\Services\AccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;

class PermissionController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Permission::orderBy('name')->get(['id', 'name'])]);
    }

    public function store(PermissionRequest $request): JsonResponse
    {
        $permission = DB::transaction(function () use ($request): Permission {
            $permission = Permission::create(['guard_name' => 'web', ...$request->validated()]);
            $request->user()->givePermissionTo($permission);

            return $permission;
        });

        return response()->json(['data' => $permission], 201);
    }

    public function update(PermissionRequest $request, Permission $permission, AccessService $access): JsonResponse
    {
        $access->authorizePermission($request->user(), $permission);
        $permission->update($request->validated());

        return response()->json(['data' => $permission]);
    }

    public function destroy(Request $request, Permission $permission, AccessService $access): Response
    {
        $access->authorizePermission($request->user(), $permission);
        $permission->delete();

        return response()->noContent();
    }
}
