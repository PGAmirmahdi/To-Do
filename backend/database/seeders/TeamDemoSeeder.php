<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use RuntimeException;

class TeamDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Sample team accounts are only available in local and testing environments.');
        }

        $passwords = Validator::make(config('panel.demo'), [
            'owner_password' => ['required', 'string', 'min:12', 'max:72'],
            'team_password' => ['required', 'string', 'min:12', 'max:72', 'different:owner_password'],
        ], [
            'owner_password.required' => 'Set TD_TEAM_OWNER_PASSWORD before running the seeder.',
            'team_password.required' => 'Set TD_TEAM_DEMO_PASSWORD before running the seeder.',
        ])->validate();

        DB::transaction(function () use ($passwords): void {
            $this->call(AccessSeeder::class);

            $accounts = [
                'admin' => ['آرمان نادری', 'super-admin', 'مدیر پنل'],
                'cto' => ['کیان رضایی', 'cto', 'مدیر فنی'],
                'project-manager' => ['نگار محمودی', 'manager', 'مدیر پروژه'],
                'product-manager' => ['رها شریفی', 'product-manager', 'مدیر محصول'],
                'frontend' => ['سپهر کریمی', 'frontend-developer', 'برنامه‌نویس فرانت‌اند'],
                'backend' => ['آوا حسینی', 'backend-developer', 'برنامه‌نویس بک‌اند'],
                'fullstack' => ['پارسا بهرامی', 'fullstack-developer', 'برنامه‌نویس فول‌استک'],
                'qa' => ['سحر میرزایی', 'qa-engineer', 'کارشناس تضمین کیفیت'],
                'designer' => ['نیلوفر صادقی', 'product-designer', 'طراح محصول'],
                'member' => ['مهراد احمدی', 'member', 'عضو تیم'],
                'viewer' => ['دریا مرادی', 'viewer', 'مشاهده‌گر'],
            ];

            foreach ($accounts as $identifier => [$name, $role, $previousName]) {
                $user = User::firstOrCreate(['email' => $identifier.'@td.test'], [
                    'name' => $name,
                    'active' => true,
                    'password' => $role === 'super-admin' ? $passwords['owner_password'] : $passwords['team_password'],
                ]);

                if ($user->wasRecentlyCreated) {
                    $user->assignRole($role);
                } elseif ($user->name === $previousName) {
                    User::whereKey($user->id)->where('name', $previousName)->update(['name' => $name]);
                }
            }
        });
    }
}
