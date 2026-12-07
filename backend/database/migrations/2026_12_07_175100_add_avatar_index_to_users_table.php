<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->unsignedTinyInteger('avatar_index')->nullable();
        });

        $avatars = range(1, 25);
        shuffle($avatars);
        $next = 0;

        DB::table('users')->select('id')->whereNull('avatar_index')->eachById(function (object $user) use ($avatars, &$next): void {
            DB::table('users')->where('id', $user->id)->whereNull('avatar_index')
                ->update(['avatar_index' => $avatars[$next++ % count($avatars)]]);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('avatar_index');
        });
    }
};
