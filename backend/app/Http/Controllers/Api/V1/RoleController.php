<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Access\RoleRequest;
use App\Services\AccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function __construct(private AccessService $access) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => Role::with('permissions:id,name')->orderBy('name')->get()]);
    }

    public function store(RoleRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->access->saveRole($request->user(), new Role, $request->validated())->load('permissions:id,name')], 201);
    }

    public function update(RoleRequest $request, Role $role): JsonResponse
    {
        return response()->json(['data' => $this->access->saveRole($request->user(), $role, $request->validated())->load('permissions:id,name')]);
    }

    public function destroy(Request $request, Role $role): Response
    {
        $this->access->deleteRole($request->user(), $role);

        return response()->noContent();
    }
}
