<p align="center">
  <img src="docs/readme/td-logo.png" alt="لوگوی TD" width="160">
</p>

<h1 align="center">TD · پنل مدیریت وظایف</h1>

<p align="center" dir="rtl">
  برد کانبان فارسی برای برنامه‌ریزی کارهای تیم، تقسیم وظایف و پیگیری نتیجه‌ها
</p>

<div dir="rtl">

**TD** کارهای تیم را روی یک برد مشترک جمع می‌کند. برای هر کار می‌توانید مسئول، توضیحات و پیوست مشخص کنید، جابه‌جایی آن را روی برد دنبال کنید و نتیجه‌اش را ثبت کنید. داشبورد تعداد وظایف، روند هفتگی و فعالیت‌های اخیر را در یک نگاه نشان می‌دهد.

## نمای برنامه

تصاویر از خود برنامه با داده‌های نمونه گرفته شده‌اند.

### برد کانبان

![برد فارسی TD با سه ستون، کارت‌های وضعیت‌دار و فیلترهای جست‌وجو و مسئول](docs/readme/kanban.png)

### داشبورد تیم

![داشبورد TD با آمار وظایف، نمودار فعالیت هفتگی و فهرست وظایف کاربر](docs/readme/dashboard.png)

### ورود و نسخهٔ موبایل

| صفحهٔ ورود | برد در موبایل |
| --- | --- |
| <img src="docs/readme/login.png" alt="صفحهٔ ورود TD با گزینه‌های شمارهٔ همراه، ایمیل و گوگل" width="660"> | <img src="docs/readme/mobile.png" alt="برد کانبان TD در صفحهٔ موبایل" width="230"> |

<details>
<summary>نمایش موشن لوگو در لودینگ</summary>

<p align="center">
  <img src="docs/readme/td-motion.webp" alt="موشن لوگوی TD با حرکت حروف متصل و یک برش نورانی" width="192">
</p>

</details>

## امکانات

| بخش | کاربرد |
| --- | --- |
| **برد وظایف** | ساخت ستون و کارت، مرتب‌سازی با ماوس یا صفحه‌کلید، جست‌وجو و فیلتر بر اساس مسئول، وضعیت و آرشیو |
| **پیگیری کار** | تخصیص مسئول، پیوست فایل، ثبت نتیجه و یادداشت، آرشیو و بازیابی کارت |
| **داشبورد** | آمار وضعیت‌ها، نمودار فعالیت هفتگی، وظایف من و خط زمانی تغییرات |
| **حساب و دسترسی** | مدیریت کاربران و نقش‌ها، ورود با ایمیل و رمز، پیامک، گوگل یا تأیید از دستگاه ثبت‌شده |
| **اعلان و همگام‌سازی** | اعلان درون‌برنامه‌ای، اعلان مرورگر با Firebase و به‌روزرسانی زندهٔ برد با Reverb |
| **رابط کاربری** | رابط فارسی راست‌چین، چیدمان واکنش‌گرا و نسخهٔ ثابت لوگو برای تنظیم کاهش حرکت |

## ساختار پروژه

| پوشه | فناوری و مسئولیت |
| --- | --- |
| `frontend/` | Next.js، React، TypeScript، Material UI و dnd-kit برای رابط کاربری، برد و داشبورد |
| `backend/` | Laravel، Sanctum و Eloquent برای API، نشست و دسترسی‌ها، وظایف و اعلان‌ها |
| `docs/readme/` | تصاویر محصول و موشن لوگو برای همین راهنما |

در محیط توسعه، فرانت‌اند درخواست‌های `/api/v1/` را به Laravel می‌فرستد. تنظیم پیش‌فرض بک‌اند از SQLite استفاده می‌کند و می‌توان آن را با متغیرهای `DB_*` به MySQL متصل کرد.

## اجرای محلی

در حال حاضر این مخزن عمومی مستندات و تصاویر TD را دارد. دستورهای زیر برای اجرا از ریشهٔ یک نسخهٔ کامل از سورس پروژه‌اند که پوشه‌های `frontend/` و `backend/` را در اختیار دارد.

**پیش‌نیازها** شامل Node.js 20.9 یا بالاتر، npm، PHP 8.4.1 یا بالاتر برای وابستگی‌های قفل‌شده، Composer 2، MySQL و افزونهٔ PHP `pdo_mysql` است.

### ۱. راه‌اندازی API و ساخت مدیر

ابتدا در MySQL یک دیتابیس و کاربر مخصوص پنل بسازید. پس از ساخت `backend/.env`، مقادیر `DB_HOST`، `DB_PORT`، `DB_DATABASE`، `DB_USERNAME` و `DB_PASSWORD` را با اتصال MySQL خود هماهنگ کنید.

<div dir="ltr">

```bash
cd backend
composer install
if [ ! -f .env ]; then
  cp .env.example .env
  php artisan key:generate
fi
# Fill in the MySQL credentials in .env before continuing.
php artisan migrate --seed
php artisan panel:admin admin@example.com --name="مدیر پنل"
php artisan serve --host=127.0.0.1 --port=8000
```

</div>

فرمان `panel:admin` رمز عبور را در ترمینال می‌پرسد. برای ورود با شمارهٔ همراه، می‌توانید هنگام ساخت مدیر شماره را با `--phone` اضافه کنید.

برای ساخت حساب‌های آزمایشی، دو رمز جداگانه با حداقل ۱۲ نویسه در متغیرهای محیطی `TD_TEAM_OWNER_PASSWORD` و `TD_TEAM_DEMO_PASSWORD` تنظیم کنید و از پوشهٔ بک‌اند `php artisan db:seed --class=TeamDemoSeeder` را اجرا کنید. سیدر فقط در محیط توسعه یا تست اجرا می‌شود. حساب مدیر اصلی `admin@td.test` است. نمونه‌های تیم شامل `cto@td.test`، `frontend@td.test`، `backend@td.test`، `qa@td.test` و `viewer@td.test` هستند. ورود با گزینهٔ ایمیل و رمز انجام می‌شود.

### ۲. اجرای فرانت‌اند

از ریشهٔ پروژه در یک ترمینال دیگر اجرا کنید.

<div dir="ltr">

```bash
cd frontend
npm ci
test -f .env.local || cp .env.example .env.local
npm run dev
```

</div>

برای ورود، صفحهٔ `http://localhost:3000` را باز کنید و ایمیل و رمز کاربری را که ساختید وارد کنید. اگر پورت‌ها را تغییر می‌دهید، `LARAVEL_API_URL` در فرانت و `APP_URL`، `FRONTEND_URL` و `SANCTUM_STATEFUL_DOMAINS` در بک‌اند را هم هماهنگ کنید.

### سرویس‌های اختیاری

| سرویس | تنظیمات اصلی |
| --- | --- |
| **ملی‌پیامک** | برای ورود پیامکی یا بازیابی رمز، مقادیر `MELIPAYAMAK_*` را در بک‌اند تنظیم کنید. |
| **Google OAuth** | `GOOGLE_CLIENT_ID`، `GOOGLE_CLIENT_SECRET` و `GOOGLE_REDIRECT_URI` را تنظیم کنید. مسیر برگشت محلی پیش‌فرض `http://localhost:3000/api/v1/auth/google/callback` است. |
| **Firebase** | برای اعلان مرورگر، `FIREBASE_PUSH_ENABLED` و `FIREBASE_CREDENTIALS` در بک‌اند و مقادیر `NEXT_PUBLIC_FIREBASE_*` در فرانت را تنظیم کنید. |
| **Laravel Reverb** | برای به‌روزرسانی زنده، `BROADCAST_CONNECTION=reverb` و متغیرهای `REVERB_*` و `NEXT_PUBLIC_REVERB_*` را تنظیم کنید و از پوشهٔ بک‌اند `php artisan reverb:start` را اجرا کنید. برد بدون WebSocket به‌صورت دوره‌ای به‌روزرسانی می‌شود. |
| **ذخیرهٔ پیوست‌ها** | فایل‌ها به‌صورت پیش‌فرض در فضای خصوصی Laravel ذخیره می‌شوند. دیسک ذخیره و محدودیت‌ها با متغیرهای `TASK_BOARD_ATTACHMENT_*` تنظیم می‌شوند. |

## بررسی و ساخت

این فرمان‌ها را از ریشهٔ سورس کامل اجرا کنید.

<div dir="ltr">

```bash
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run build
(cd backend && php artisan test)
```

</div>

رابط پنل بر پایهٔ [Material Kit React](https://github.com/minimal-ui-kit/material-kit-react) از Minimal UI توسعه داده شده است.

</div>
