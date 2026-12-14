<?php

namespace App\Console\Commands;

use App\Services\HabitReminderService;
use Illuminate\Console\Command;

class SendHabitRemindersCommand extends Command
{
    protected $signature = 'habits:send-reminders';

    protected $description = 'Send desktop notifications for due habit reminders that have not been completed today';

    public function handle(HabitReminderService $reminderService): int
    {
        $sent = $reminderService->sendDueReminders();

        $this->info("Sent {$sent} habit ".($sent === 1 ? 'reminder' : 'reminders').'.');

        return self::SUCCESS;
    }
}
