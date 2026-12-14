<?php

namespace Tests\Unit;

use App\Models\Habit;
use App\Models\HabitReminder;
use App\Services\HabitReminderService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Native\Desktop\Facades\Notification;
use Tests\TestCase;

class HabitReminderServiceTest extends TestCase
{
    use RefreshDatabase;

    private HabitReminderService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new HabitReminderService;
    }

    public function test_build_prompt_formats_natural_reminder_messages(): void
    {
        $read = new Habit(['name' => 'Read 10 pages']);
        $walk = new Habit(['name' => 'Go for a walk!']);
        $acronym = new Habit(['name' => 'SQL drills']);

        $this->assertSame('Time to read 10 pages.', $this->service->buildPrompt($read));
        $this->assertSame('Time to go for a walk.', $this->service->buildPrompt($walk));
        $this->assertSame('Time to SQL drills.', $this->service->buildPrompt($acronym));
    }

    public function test_reminder_respects_timezone_weekday_enabled_and_completion_rules(): void
    {
        // Monday 2026-12-14 07:30 UTC == 09:30 Africa/Cairo (UTC+2)
        $utcInstant = Carbon::parse('2026-12-14 07:30:00', 'UTC');

        $habit = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        $reminder = HabitReminder::create([
            'habit_id' => $habit->id,
            'reminder_time' => '09:30',
            'repeat_type' => HabitReminder::REPEAT_WEEKDAYS,
            'repeat_days' => [1, 3, 5], // Mon, Wed, Fri
            'enabled' => true,
            'timezone' => 'Africa/Cairo',
        ]);

        // Exact local match (Monday 09:30 Cairo) -> due!
        $this->assertTrue($this->service->isDueAt($reminder, $utcInstant));

        // Wrong minute -> not due
        $this->assertFalse($this->service->isDueAt($reminder, $utcInstant->copy()->addMinute()));

        // Wrong weekday (Tuesday 09:30 Cairo) -> not due
        $this->assertFalse($this->service->isDueAt($reminder, $utcInstant->copy()->addDay()));

        // Disabled -> not due
        $reminder->update(['enabled' => false]);
        $this->assertFalse($this->service->isDueAt($reminder, $utcInstant));

        // Re-enable, then mark habit completed today -> MUST NOT send reminder
        $reminder->update(['enabled' => true]);
        $habit->completions()->create(['completed_date' => '2026-12-14']);
        $reminder->load('habit.completions');
        $this->assertFalse($this->service->isDueAt($reminder, $utcInstant));
    }

    public function test_send_due_reminders_dispatches_notification_once_and_skips_completed_habits(): void
    {
        $now = Carbon::parse('2026-12-14 09:00:00', 'UTC');

        $dueHabit = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        $dueReminder = HabitReminder::create([
            'habit_id' => $dueHabit->id,
            'reminder_time' => '09:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        $completedHabit = Habit::create([
            'name' => 'Drink water',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);
        $completedHabit->completions()->create(['completed_date' => '2026-12-14']);

        HabitReminder::create([
            'habit_id' => $completedHabit->id,
            'reminder_time' => '09:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        $mock = Notification::shouldReceive('title')
            ->once()
            ->with('Read 10 pages')
            ->andReturnSelf();
        $mock->shouldReceive('message')
            ->once()
            ->with('Time to read 10 pages.')
            ->andReturnSelf();
        $mock->shouldReceive('reference')
            ->once()
            ->with("habit-reminder-{$dueHabit->id}-2026-12-14")
            ->andReturnSelf();
        $mock->shouldReceive('show')
            ->once()
            ->andReturnSelf();

        // First run sends 1 notification (skips already-completed habit)
        $this->assertSame(1, $this->service->sendDueReminders($now));

        $dueReminder->refresh();
        $this->assertSame('2026-12-14', $dueReminder->last_sent_date);

        // Second run at the same minute sends 0 (no duplicates on the same day)
        $this->assertSame(0, $this->service->sendDueReminders($now));
    }
}
