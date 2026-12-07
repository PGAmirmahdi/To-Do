<?php

return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:3000'),
    'demo' => [
        'owner_password' => env('TD_TEAM_OWNER_PASSWORD'),
        'team_password' => env('TD_TEAM_DEMO_PASSWORD'),
    ],
    'local_otp' => env('PANEL_LOCAL_OTP', false),
    'sms' => [
        'driver' => env('SMS_DRIVER', 'melipayamak'),
        'username' => env('MELIPAYAMAK_USERNAME'),
        'password' => env('MELIPAYAMAK_PASSWORD'),
        'pattern' => env('MELIPAYAMAK_PATTERN'),
        'pattern_with_name' => env('MELIPAYAMAK_PATTERN_WITH_NAME', false),
        'reset_pattern' => env('MELIPAYAMAK_RESET_PATTERN'),
        'reset_pattern_with_name' => env('MELIPAYAMAK_RESET_PATTERN_WITH_NAME', false),
        'sender' => env('MELIPAYAMAK_SENDER'),
        'console_url' => env('MELIPAYAMAK_CONSOLE_URL'),
    ],
    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_REDIRECT_URI'),
    ],
];
