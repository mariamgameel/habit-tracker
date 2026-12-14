<?php

namespace Tests\Feature;

use App\Models\Habit;
use App\Models\HabitCompletion;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HabitTrackerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-14 10:00:00')); // Monday
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_dashboard_renders_empty_state_when_no_habits_exist(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Habits/Index')
                ->has('habits', 0)
                ->where('dailySummary.completed', 0)
                ->where('dailySummary.total', 0)
                ->where('dailySummary.percentage', 0)
            );
    }

    public function test_user_can_create_habit_and_name_is_validated(): void
    {
        // Reject empty name
        $this->post('/habits', [
            'name' => '   ',
            'schedule_type' => 'daily',
        ])->assertSessionHasErrors('name');

        // Reject weekday schedule with no days chosen
        $this->post('/habits', [
            'name' => 'Stretch',
            'schedule_type' => 'weekdays',
            'schedule_days' => [],
        ])->assertSessionHasErrors('schedule_days');

        // Valid creation with default start date = today
        $this->post('/habits', [
            'name' => 'Go for a walk',
            'description' => '20 minutes outside',
            'schedule_type' => 'weekdays',
            'schedule_days' => [1, 3, 5],
        ])->assertRedirect(route('habits.index'));

        $this->assertDatabaseHas('habits', [
            'name' => 'Go for a walk',
            'description' => '20 minutes outside',
            'schedule_type' => 'weekdays',
        ]);

        $habit = Habit::firstOrFail();
        $this->assertSame('2026-12-14', $habit->start_date->toDateString());
        $this->assertSame([1, 3, 5], $habit->schedule_days);
    }

    public function test_user_can_complete_undo_and_cannot_create_duplicate_completions(): void
    {
        $habit = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        // Complete today
        $this->post("/habits/{$habit->id}/complete")->assertRedirect();
        $this->assertDatabaseCount('habit_completions', 1);

        // Calling complete again must NOT create a duplicate
        $this->post("/habits/{$habit->id}/complete")->assertRedirect();
        $this->assertDatabaseCount('habit_completions', 1);

        // Database unique constraint also enforces no duplicate rows
        $this->expectException(QueryException::class);
        try {
            HabitCompletion::create([
                'habit_id' => $habit->id,
                'completed_date' => '2026-12-14',
            ]);
        } finally {
            // Verify undo via toggle works cleanly
            $this->post("/habits/{$habit->id}/toggle")->assertRedirect();
            $this->assertDatabaseCount('habit_completions', 0);
        }
    }

    public function test_toggle_marks_complete_updates_daily_summary_and_undoes_same_day(): void
    {
        $habit = Habit::create([
            'name' => 'Meditate',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        $this->post("/habits/{$habit->id}/toggle")->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Habits/Index')
                ->where('dailySummary.completed', 1)
                ->where('dailySummary.total', 1)
                ->where('dailySummary.percentage', 100)
                ->where('habits.0.completed_today', true)
                ->where('habits.0.current_streak', 1)
            );

        // Toggle again to undo today
        $this->post("/habits/{$habit->id}/toggle")->assertRedirect();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('dailySummary.completed', 0)
                ->where('dailySummary.percentage', 0)
                ->where('habits.0.completed_today', false)
                ->where('habits.0.current_streak', 0)
            );
    }

    public function test_habit_detail_shows_history_and_supports_month_navigation(): void
    {
        $habit = Habit::create([
            'name' => 'Practice guitar',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-11-28',
        ]);

        $habit->completions()->create(['completed_date' => '2026-11-28']);
        $habit->completions()->create(['completed_date' => '2026-11-30']);

        // Navigate to previous month (November 2026)
        $this->get("/habits/{$habit->id}?year=2026&month=11")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Habits/Show')
                ->where('habit.name', 'Practice guitar')
                ->where('history.year', 2026)
                ->where('history.month', 11)
                ->where('history.month_label', 'November 2026')
                ->where('history.completed_count', 2)
                ->where('history.missed_count', 1) // Nov 29 missed
                ->has('history.days', 3)
            );
    }

    public function test_user_can_edit_and_delete_habit_with_completion_history(): void
    {
        $habit = Habit::create([
            'name' => 'Walk',
            'description' => 'Short walk',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-10',
        ]);

        $habit->completions()->create(['completed_date' => '2026-12-10']);
        $habit->completions()->create(['completed_date' => '2026-12-11']);

        // Edit habit
        $this->put("/habits/{$habit->id}", [
            'name' => 'Morning Walk',
            'description' => '30 min brisk walk',
            'schedule_type' => 'weekdays',
            'schedule_days' => [1, 2, 3, 4, 5],
        ])->assertRedirect();

        $habit->refresh();
        $this->assertSame('Morning Walk', $habit->name);
        $this->assertSame('30 min brisk walk', $habit->description);
        $this->assertSame('weekdays', $habit->schedule_type);
        $this->assertSame([1, 2, 3, 4, 5], $habit->schedule_days);

        // Delete habit -> should remove habit and cascade delete completion history
        $this->delete("/habits/{$habit->id}")->assertRedirect(route('habits.index'));

        $this->assertDatabaseMissing('habits', ['id' => $habit->id]);
        $this->assertDatabaseCount('habit_completions', 0);
    }
}
