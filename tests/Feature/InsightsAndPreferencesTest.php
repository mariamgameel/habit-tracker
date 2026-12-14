<?php

namespace Tests\Feature;

use App\Models\AppSetting;
use App\Models\Habit;
use App\Models\HabitReminder;
use App\Services\HabitReminderService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Native\Desktop\Facades\Notification;
use Tests\TestCase;

class InsightsAndPreferencesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-14 11:00:00', 'UTC'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_categories_completion_notes_and_insights_filtering_work_end_to_end(): void
    {
        $this->post('/habits', [
            'name' => 'Morning Run',
            'category' => 'Health',
            'schedule_type' => 'daily',
            'start_date' => '2026-12-10',
        ])->assertRedirect(route('habits.index'));

        $this->post('/habits', [
            'name' => 'Read Docs',
            'category' => 'Learning',
            'schedule_type' => 'weekly_target',
            'weekly_target' => 3,
            'start_date' => '2026-12-10',
        ])->assertRedirect(route('habits.index'));

        $run = Habit::where('name', 'Morning Run')->firstOrFail();

        // Complete with note, then update note
        $this->post("/habits/{$run->id}/complete", ['note' => 'Felt great!'])->assertRedirect();
        $this->assertDatabaseHas('habit_completions', [
            'habit_id' => $run->id,
            'completed_date' => '2026-12-14',
            'note' => 'Felt great!',
        ]);

        $this->patch("/habits/{$run->id}/note", [
            'completed_date' => '2026-12-14',
            'note' => '5km in 27 minutes',
        ])->assertRedirect();

        // Verify note appears in Habit Detail history
        $this->get("/habits/{$run->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Habits/Show')
                ->where('habit.category', 'Health')
                ->where('habit.today_note', '5km in 27 minutes')
            );

        // Progress Insights page with category filter
        $this->get('/insights?category=Health')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Insights/Index')
                ->where('insights.filters.category', 'Health')
                ->has('insights.comparison', 1)
                ->where('insights.comparison.0.name', 'Morning Run')
                ->has('insights.heatmap.weeks', 12)
                ->has('insights.weeklyTrend', 8)
                ->has('insights.monthlyTrend', 6)
            );
    }

    public function test_missed_reminders_snooze_and_dismiss_work_properly(): void
    {
        // Now is 11:00 UTC -> a 09:00 UTC reminder never sent today is "missed"
        $habit = Habit::create([
            'name' => 'Stretch',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        $reminder = HabitReminder::create([
            'habit_id' => $habit->id,
            'reminder_time' => '09:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('missedReminders', 1)
                ->where('missedReminders.0.habit_name', 'Stretch')
            );

        // Snooze for 30 minutes -> hides from missed list and fires at 11:30 UTC
        $this->post("/habits/{$habit->id}/reminder/snooze", ['minutes' => 30])->assertRedirect();
        $reminder->refresh();
        $this->assertNotNull($reminder->snoozed_until);

        $service = new HabitReminderService;
        $this->assertCount(0, $service->missedRemindersToday(Carbon::parse('2026-12-14 11:10:00', 'UTC')));
        $this->assertFalse($service->isDueAt($reminder, Carbon::parse('2026-12-14 11:15:00', 'UTC')));
        $this->assertTrue($service->isDueAt($reminder, Carbon::parse('2026-12-14 11:30:00', 'UTC')));

        // Sending due reminders at 11:30 dispatches notification and clears snooze
        $mock = Notification::shouldReceive('title')->once()->with('Stretch')->andReturnSelf();
        $mock->shouldReceive('message')->once()->with('Time to stretch.')->andReturnSelf();
        $mock->shouldReceive('reference')->once()->andReturnSelf();
        $mock->shouldReceive('show')->once()->andReturnSelf();

        $this->assertSame(1, $service->sendDueReminders(Carbon::parse('2026-12-14 11:30:00', 'UTC')));
        $this->assertNull($reminder->fresh()->snoozed_until);

        // Test dismissing a missed reminder for another habit
        $habit2 = Habit::create([
            'name' => 'Hydrate',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);
        HabitReminder::create([
            'habit_id' => $habit2->id,
            'reminder_time' => '08:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        $this->post("/habits/{$habit2->id}/reminder/dismiss-missed")->assertRedirect();
        $this->assertCount(0, $service->missedRemindersToday(Carbon::parse('2026-12-14 11:00:00', 'UTC')));
    }

    public function test_user_can_update_preferences_and_validation_enforces_allowed_values(): void
    {
        $this->put('/settings', [
            'theme' => 'invalid-theme',
            'week_starts_on' => 3,
            'daily_goal_percent' => 5,
        ])->assertSessionHasErrors(['theme', 'week_starts_on', 'daily_goal_percent']);

        $this->from('/settings')->put('/settings', [
            'theme' => 'dark',
            'week_starts_on' => 7,
            'daily_goal_percent' => 90,
            'open_at_login' => true,
        ])->assertRedirect('/settings');

        $prefs = AppSetting::preferences();
        $this->assertSame('dark', $prefs['theme']);
        $this->assertSame(7, $prefs['week_starts_on']);
        $this->assertSame(90, $prefs['daily_goal_percent']);
        $this->assertTrue($prefs['open_at_login']);
    }
}
