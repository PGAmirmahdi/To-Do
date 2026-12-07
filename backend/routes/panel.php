<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\GoogleOAuthController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\PermissionController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\PushDeviceController;
use App\Http\Controllers\Api\V1\RoleController;
use App\Http\Controllers\Api\V1\TaskAttachmentController;
use App\Http\Controllers\Api\V1\TaskBoardController;
use App\Http\Controllers\Api\V1\TaskBoxController;
use App\Http\Controllers\Api\V1\TaskCardController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Middleware\RequireActiveAccount;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function (): void {
    Route::controller(AuthController::class)->group(function (): void {
        Route::post('identify', 'identify')->middleware('throttle:20,1,identify');
        Route::post('password', 'password')->middleware('throttle:15,1,password-login');
        Route::post('send', 'send')->middleware('throttle:8,1,sms-send');
        Route::post('verify', 'verify')->middleware('throttle:20,1,sms-verify');
        Route::post('password/send', 'recoverySend')->middleware('throttle:8,1,recovery-send');
        Route::post('password/verify', 'recoveryVerify')->middleware('throttle:20,1,recovery-verify');
        Route::post('password/reset', 'recoveryReset')->middleware('throttle:10,1,recovery-reset');
        Route::post('push/devices', 'devices')->middleware('throttle:15,1,push-devices');
        Route::post('push/send', 'pushSend')->middleware('throttle:8,1,push-send');
        Route::post('push/verify', 'pushVerify')->middleware('throttle:20,1,push-verify');
        Route::post('logout', 'logout')->middleware('auth:sanctum');
    });
    Route::post('google/start', [GoogleOAuthController::class, 'start'])->middleware('throttle:10,1,google-start');
    Route::get('google/callback', [GoogleOAuthController::class, 'callback'])->middleware('throttle:20,1,google-callback')->block(20);
});

Route::middleware(['auth:sanctum', RequireActiveAccount::class])->group(function (): void {
    Route::get('auth/account', [AuthController::class, 'account']);
    Route::patch('auth/profile', [ProfileController::class, 'update']);
    Route::post('auth/google/link', [GoogleOAuthController::class, 'link'])->middleware('throttle:10,1,google-link');
    Route::post('push-devices', [PushDeviceController::class, 'store'])->middleware('throttle:10,1,push-register');

    Route::apiResource('users', UserController::class)->middleware('can:users.manage');
    Route::get('roles', [RoleController::class, 'index'])->middleware('can:users.manage');
    Route::get('role-catalog', [RoleController::class, 'index'])->middleware('can:roles.manage');
    Route::apiResource('roles', RoleController::class)->except(['index', 'show'])->middleware('can:roles.manage');
    Route::apiResource('permissions', PermissionController::class)->except(['show'])->middleware('can:roles.manage');

    Route::prefix('notifications')->controller(NotificationController::class)->group(function (): void {
        Route::get('/', 'index');
        Route::get('unread-count', 'unreadCount');
        Route::patch('{id}/read', 'read')->whereUuid('id');
        Route::post('read-all', 'readAll');
    });

    Route::middleware('can:board.view')->group(function (): void {
        Route::get('dashboard', DashboardController::class);
        Route::prefix('task-board')->group(function (): void {
            Route::get('/', [TaskBoardController::class, 'index']);
            Route::get('users', [TaskBoardController::class, 'users']);
            Route::get('cards/{cardId}', [TaskCardController::class, 'show'])->whereNumber('cardId');
            Route::post('cards/{cardId}/decision-note/{noteId}/read', [TaskCardController::class, 'readNote'])->whereNumber('cardId')->whereUuid('noteId');
            Route::get('cards/{cardId}/attachments/{attachmentId}', [TaskAttachmentController::class, 'download'])
                ->whereNumber(['cardId', 'attachmentId'])->name('task-board.attachments.download');

            Route::middleware('can:board.write')->group(function (): void {
                Route::controller(TaskBoxController::class)->group(function (): void {
                    Route::post('boxes', 'store');
                    Route::post('boxes/reorder', 'reorder');
                    Route::patch('boxes/{boxId}', 'update')->whereNumber('boxId');
                    Route::delete('boxes/{boxId}', 'destroy')->whereNumber('boxId');
                });
                Route::controller(TaskCardController::class)->group(function (): void {
                    Route::post('boxes/{boxId}/cards', 'store')->whereNumber('boxId');
                    Route::post('cards/reorder', 'reorder');
                    Route::patch('cards/{cardId}', 'update')->whereNumber('cardId');
                    Route::delete('cards/{cardId}', 'destroy')->whereNumber('cardId');
                    Route::post('cards/{cardId}/archive', 'archive')->whereNumber('cardId');
                    Route::post('cards/{cardId}/restore', 'restore')->whereNumber('cardId');
                    Route::post('cards/{cardId}/decision', 'decide')->whereNumber('cardId');
                    Route::patch('cards/{cardId}/decision-note', 'updateNote')->whereNumber('cardId');
                    Route::post('cards/{cardId}/reopen', 'reopen')->whereNumber('cardId');
                });
                Route::post('cards/{cardId}/attachments', [TaskAttachmentController::class, 'store'])->whereNumber('cardId');
                Route::delete('cards/{cardId}/attachments/{attachmentId}', [TaskAttachmentController::class, 'destroy'])->whereNumber(['cardId', 'attachmentId']);
            });
        });
    });
});
