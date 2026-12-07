<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json(['name' => config('app.name')]));
Route::prefix('api/v1')->group(base_path('routes/panel.php'));
