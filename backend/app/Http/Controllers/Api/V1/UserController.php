<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Access\UserRequest;
use App\Models\User;
use App\Services\AccessService;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\QueryBuilder;

class UserController extends Controller
{
    public function __construct(private AccessService $access) {}

    public function index(Request $request): JsonResponse
    {
        $users = QueryBuilder::for(User::query()->with(['roles.permissions', 'permissions']))
            ->allowedFilters('name', 'email', 'phone', AllowedFilter::exact('active'))
            ->allowedSorts('name', 'id')->defaultSort('-id')->paginate(25);
        $users->through(fn (User $user) => AuthService::account($user) + ['active' => $user->active]);

        return response()->json($users);
    }

    public function store(UserRequest $request): JsonResponse
    {
        return response()->json(['data' => AuthService::account($this->access->saveUser($request->user(), new User, $request->validated()))], 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json(['data' => AuthService::account($user) + ['active' => $user->active]]);
    }

    public function update(UserRequest $request, User $user): JsonResponse
    {
        return response()->json(['data' => AuthService::account($this->access->saveUser($request->user(), $user, $request->validated()))]);
    }

    public function destroy(Request $request, User $user): Response
    {
        $this->access->deleteUser($request->user(), $user);

        return response()->noContent();
    }
}
