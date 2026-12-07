<?php

return [
    'attachments' => [
        'disk' => env('TASK_BOARD_ATTACHMENT_DISK', 'local'),
        'directory' => env('TASK_BOARD_ATTACHMENT_PATH', 'task-board/attachments'),
        'max_size_kb' => (int) env('TASK_BOARD_ATTACHMENT_MAX_SIZE_KB', 20480),
        'max_files_per_request' => (int) env('TASK_BOARD_ATTACHMENT_MAX_FILES', 10),
    ],
    'push_enabled' => env('FIREBASE_PUSH_ENABLED', false),
];
