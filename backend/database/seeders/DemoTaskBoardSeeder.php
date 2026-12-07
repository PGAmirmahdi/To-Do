<?php

namespace Database\Seeders;

use App\Models\AdminTaskBoard;
use App\Models\User;
use App\Services\TaskBoardService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DemoTaskBoardSeeder extends Seeder
{
    private const COLUMNS = [
        'صف کار' => [
            ['مرور بازخورد کاربران', 'بازخوردهای نسخهٔ فعلی را دسته‌بندی کنید و موارد پرتکرار را مشخص کنید.'],
            ['طراحی گردش کار شروع پروژه', 'مراحل ساخت پروژه و دعوت از اولین عضو تیم را در یک طرح اولیه نمایش دهید.'],
            ['برنامه‌ریزی خروجی گزارش‌ها', 'ستون‌ها و فیلترهای موردنیاز برای خروجی گزارش وظایف را مشخص کنید.'],
            ['بررسی تجربهٔ کار با صفحه‌کلید', 'ناوبری برد و جابه‌جایی کارت‌ها با صفحه‌کلید را ارزیابی کنید.'],
        ],
        'آمادهٔ شروع' => [
            ['تکمیل فرم ساخت وظیفه', 'اعتبارسنجی عنوان و انتخاب مسئول را در فرم ساخت کارت بررسی کنید.'],
            ['آماده‌سازی متن اعلان‌ها', 'متن فارسی اعلان تخصیص، تغییر وضعیت و آرشیو را یکدست کنید.'],
            ['بازبینی نمایش برد در موبایل', 'اسکرول ستون‌ها و خوانایی کارت‌ها در دو عرض رایج موبایل را بررسی کنید.'],
            ['تهیهٔ سناریوهای تست نقش‌ها', 'برای مدیر، متخصص و مشاهده‌گر سناریوی مشاهده و ویرایش آماده کنید.'],
        ],
        'در حال انجام' => [
            ['یکپارچه‌سازی فیلتر مسئولان', 'فیلتر اعضا را به جست‌وجوی چندانتخابی برد متصل کنید.'],
            ['بهبود کارایی تایم‌لاین', 'زمان دریافت فعالیت‌ها و تعداد درخواست‌های داشبورد را اندازه بگیرید.'],
            ['بازطراحی حالت برد خالی', 'برای شروع کار، مسیر ساخت اولین ستون و کارت را واضح کنید.'],
            ['بررسی پاسخ API در حالت خطا', 'خطاهای اعتبارسنجی و فقدان دسترسی را در جریان‌های اصلی بررسی کنید.'],
        ],
        'در بازبینی' => [
            ['بازبینی دسترسی به پیوست‌ها', 'دانلود فایل در نقش‌های مجاز و غیرمجاز را بررسی کنید.'],
            ['کنترل چیدمان کارت‌ها در RTL', 'ترتیب ستون‌ها، آواتارها و فاصلهٔ برچسب‌ها را در نمایش راست‌چین بررسی کنید.'],
            ['تأیید آمار پیشخوان', 'تعداد کارت‌های در انتظار و انجام‌شده را با داده‌های برد مقایسه کنید.'],
            ['مرور تنظیمات نشست ورود', 'ورود و خروج و وضعیت نشست بعد از بازخوانی را آزمایش کنید.'],
        ],
        'انجام‌شده' => [
            ['آماده‌سازی دیتابیس MySQL', 'ساختار جدول‌ها و دادهٔ اولیهٔ دسترسی‌ها را راه‌اندازی کنید.', 'مایگریشن‌ها روی MySQL بررسی شدند.'],
            ['تعریف نقش‌های تیم', 'مجوزهای مدیر، اعضای تیم و مشاهده‌گر را مشخص کنید.', 'دسترسی نمونه‌ها در پنل تأیید شد.'],
            ['راه‌اندازی مسیر ورود با ایمیل', 'ورود با ایمیل و رسیدن به پیشخوان را بررسی کنید.', 'جریان ورود و خروج آزمایش شد.'],
            ['ساخت نسخهٔ اولیهٔ برد', 'ستون‌های اصلی و جریان تخصیص وظایف را آماده کنید.', 'ثبت و تخصیص کارت‌ها بررسی شد.'],
        ],
    ];

    public function run(TaskBoardService $tasks): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new RuntimeException('Sample tasks are only available in local and testing environments.');
        }

        $pushEnabled = config('admin_task_board.push_enabled');
        config(['admin_task_board.push_enabled' => false]);

        try {
            DB::transaction(function () use ($tasks): void {
                $board = AdminTaskBoard::firstOrCreate(
                    ['slug' => TaskBoardService::SLUG],
                    ['title' => 'برد وظایف'],
                );
                $board = AdminTaskBoard::lockForUpdate()->findOrFail($board->id);

                if ($board->boxes()->exists()) {
                    $this->command?->info('The board already has columns. Sample tasks were skipped.');

                    return;
                }

                $team = User::where('email', 'like', '%@td.test')->where('active', true)
                    ->permission('board.view')->permission('board.write')->get();
                $owner = $team->firstWhere('email', 'admin@td.test');

                if (! $owner || $team->count() < 2) {
                    throw new RuntimeException('Run TeamDemoSeeder before creating the sample task board.');
                }

                $memberIds = $team->modelKeys();
                $assignees = $team->shuffle();
                $next = 0;
                foreach (self::COLUMNS as $title => $cards) {
                    $box = $tasks->storeBox($owner, ['title' => $title, 'user_ids' => $memberIds]);
                    foreach ($cards as $entry) {
                        [$title, $description] = $entry;
                        $note = $entry[2] ?? null;
                        if ($next === $assignees->count()) {
                            $assignees = $team->shuffle();
                            $next = 0;
                        }

                        $assignee = $assignees[$next++];
                        $card = $tasks->storeCard($owner, $box['id'], [
                            'title' => $title,
                            'description' => $description,
                            'assignee_ids' => [$assignee->id],
                        ]);

                        if (isset($note)) {
                            $tasks->decide($assignee, $card['id'], 'done', $note);
                        }
                    }
                }
            });
        } finally {
            config(['admin_task_board.push_enabled' => $pushEnabled]);
        }
    }
}
