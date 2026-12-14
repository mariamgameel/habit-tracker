<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// NativePHP automatically runs `php artisan schedule:run` every minute
// while the desktop app is open, triggering any due habit reminders.
Schedule::command('habits:send-reminders')
    ->everyMinute()
    ->withoutOverlapping();
