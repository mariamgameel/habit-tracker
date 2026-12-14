<?php

namespace Tests\Feature;

use App\Models\Habit;
use App\Models\HabitReminder;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Native\Desktop\Facades\Notification;
use Tests\TestCase;

class HabitReminderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-14 08:00:00', 'UTC'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_user_can_set_edit_toggle_and_remove_a_habit_reminder(): void
    {
        $habit = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        // Validation catches invalid time and missing weekdays
        $this->put("/habits/{$habit->id}/reminder", [
            'reminder_time' => 'invalid',
            'repeat_type' => 'weekdays',
            'repeat_days' => [],
        ])->assertSessionHasErrors(['reminder_time', 'repeat_days']);

        // Set a new reminder
        $this->put("/habits/{$habit->id}/reminder", [
            'reminder_time' => '09:00',
            'repeat_type' => 'weekdays',
            'repeat_days' => [1, 3, 5],
            'enabled' => true,
            'timezone' => 'Africa/Cairo',
        ])->assertRedirect();

        $reminder = $habit->reminder()->firstOrFail();
        $this->assertSame('09:00', $reminder->reminder_time);
        $this->assertSame('weekdays', $reminder->repeat_type);
        $this->assertSame([1, 3, 5], $reminder->repeat_days);
        $this->assertTrue($reminder->enabled);
        $this->assertSame('Africa/Cairo', $reminder->timezone);

        // Verify Habit Detail page exposes reminder props
        $this->get("/habits/{$habit->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Habits/Show')
                ->where('habit.reminder.reminder_time', '09:00')
                ->where('habit.reminder.formatted_time', '9:00 AM')
                ->where('habit.reminder.repeat_label', 'Mon, Wed, Fri')
                ->where('habit.reminder.enabled', true)
            );

        // Turn reminder off, then back on
        $this->patch("/habits/{$habit->id}/reminder/toggle")->assertRedirect();
        $this->assertFalse($reminder->fresh()->enabled);

        $this->patch("/habits/{$habit->id}/reminder/toggle")->assertRedirect();
        $this->assertTrue($reminder->fresh()->enabled);

        // Edit reminder time after a notification was already sent today -> resets last_sent_date
        $reminder->update(['last_sent_date' => '2026-12-14']);
        $this->put("/habits/{$habit->id}/reminder", [
            'reminder_time' => '20:30',
            'repeat_type' => 'daily',
            'enabled' => true,
            'timezone' => 'Africa/Cairo',
        ])->assertRedirect();

        $reminder->refresh();
        $this->assertSame('20:30', $reminder->reminder_time);
        $this->assertSame('daily', $reminder->repeat_type);
        $this->assertNull($reminder->repeat_days);
        $this->assertNull($reminder->last_sent_date);

        // Remove reminder completely
        $this->delete("/habits/{$habit->id}/reminder")->assertRedirect();
        $this->assertDatabaseCount('habit_reminders', 0);
    }

    public function test_deleting_habit_cascades_and_deletes_its_reminder(): void
    {
        $habit = Habit::create([
            'name' => 'Go for a walk',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        HabitReminder::create([
            'habit_id' => $habit->id,
            'reminder_time' => '18:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        $this->delete("/habits/{$habit->id}")->assertRedirect(route('habits.index'));
        $this->assertDatabaseCount('habit_reminders', 0);
    }

    public function test_user_can_send_test_desktop_notification(): void
    {
        $habit = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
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
            ->with("habit-reminder-test-{$habit->id}")
            ->andReturnSelf();
        $mock->shouldReceive('show')
            ->once()
            ->andReturnSelf();

        $this->post("/habits/{$habit->id}/reminder/test")
            ->assertRedirect()
            ->assertSessionHas('success', 'Test desktop notification sent!');
    }
}
