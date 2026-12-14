<?php

namespace Tests\Unit;

use App\Models\Habit;
use App\Models\HabitReminder;
use App\Services\HabitReminderService;
use App\Services\HabitScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FlexibleScheduleAndPauseTest extends TestCase
{
    use RefreshDatabase;

    private HabitScheduleService $scheduleService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->scheduleService = new HabitScheduleService;
    }

    public function test_weekly_target_schedule_tracks_weekly_progress_streaks_and_daily_summary(): void
    {
        // Monday start-of-week:
        // Week 1: Nov 30 – Dec 6 (3 completions -> met)
        // Week 2: Dec 7 – Dec 13 (3 completions -> met)
        // Week 3 (current): Dec 14 – Dec 20 (today is Wed Dec 16)
        $today = Carbon::parse('2026-12-16');

        $habit = Habit::create([
            'name' => 'Exercise',
            'schedule_type' => Habit::SCHEDULE_WEEKLY_TARGET,
            'weekly_target' => 3,
            'start_date' => '2026-11-30',
        ]);

        foreach (['2026-11-30', '2026-12-02', '2026-12-05', '2026-12-07', '2026-12-09', '2026-12-12'] as $date) {
            $habit->completions()->create(['completed_date' => $date]);
        }

        // Complete 2 times in Week 3 (Mon Dec 14, Tue Dec 15) — still 1 remaining today (Wed Dec 16)
        $habit->completions()->create(['completed_date' => '2026-12-14']);
        $habit->completions()->create(['completed_date' => '2026-12-15']);
        $habit->load(['completions', 'pauses']);

        $progress = $this->scheduleService->weeklyProgress($habit, $today, null, 1);
        $this->assertSame(2, $progress['completed']);
        $this->assertSame(3, $progress['target']);
        $this->assertFalse($progress['goal_met']);

        // In-progress week doesn't break the 2-week streak
        $this->assertSame(2, $this->scheduleService->currentStreak($habit, $today, null, 1));
        $this->assertSame(2, $this->scheduleService->longestStreak($habit, $today, null, 1));

        // Still counted in daily summary because weekly target isn't met yet
        $summaryBefore = $this->scheduleService->dailySummary(collect([$habit]), $today, 1);
        $this->assertSame(1, $summaryBefore['total']);
        $this->assertSame(0, $summaryBefore['completed']);

        // Complete 3rd time on Wed Dec 16 -> week streak becomes 3!
        $habit->completions()->create(['completed_date' => '2026-12-16']);
        $habit->load('completions');
        $this->assertSame(3, $this->scheduleService->currentStreak($habit, $today, null, 1));
        $this->assertSame(3, $this->scheduleService->longestStreak($habit, $today, null, 1));

        // On Thu Dec 17 (next day in same week, already met 3/3), daily summary does not penalize it
        $summaryThursday = $this->scheduleService->dailySummary(collect([$habit]), Carbon::parse('2026-12-17'), 1);
        $this->assertSame(0, $summaryThursday['total']);
    }

    public function test_pausing_and_resuming_habit_preserves_streak_marks_history_paused_and_skips_reminders(): void
    {
        $habit = Habit::create([
            'name' => 'Meditate',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-08',
        ]);

        // Completed Dec 8, 9, 10 (3-day streak)
        foreach (['2026-12-08', '2026-12-09', '2026-12-10'] as $date) {
            $habit->completions()->create(['completed_date' => $date]);
        }

        $reminder = HabitReminder::create([
            'habit_id' => $habit->id,
            'reminder_time' => '09:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        // Pause on Dec 11
        $this->scheduleService->pauseHabit($habit, Carbon::parse('2026-12-11'));
        $habit->load(['completions', 'pauses']);

        // While paused on Dec 12: excluded from daily summary, reminder skipped, streak preserved at 3
        $summaryPaused = $this->scheduleService->dailySummary(collect([$habit]), Carbon::parse('2026-12-12'));
        $this->assertSame(0, $summaryPaused['total']);
        $this->assertSame(3, $this->scheduleService->currentStreak($habit, Carbon::parse('2026-12-12')));

        $reminderService = new HabitReminderService($this->scheduleService);
        $this->assertFalse($reminderService->isDueAt($reminder->fresh(['habit.pauses', 'habit.completions']), Carbon::parse('2026-12-12 09:00:00', 'UTC')));

        // Resume on Dec 14 and complete Dec 14 -> paused days (Dec 11-13) do NOT break the streak!
        $this->scheduleService->resumeHabit($habit, Carbon::parse('2026-12-14'));
        $habit->completions()->create(['completed_date' => '2026-12-14']);
        $habit->load(['completions', 'pauses']);

        $this->assertSame(4, $this->scheduleService->currentStreak($habit, Carbon::parse('2026-12-14')));

        // History marks Dec 11-13 as 'paused', NOT 'missed'
        $history = $this->scheduleService->monthlyHistory($habit, 2026, 12, Carbon::parse('2026-12-14'));
        $byDate = collect($history['days'])->keyBy('date');

        $this->assertSame('paused', $byDate['2026-12-11']['status']);
        $this->assertSame('paused', $byDate['2026-12-12']['status']);
        $this->assertSame('paused', $byDate['2026-12-13']['status']);
        $this->assertSame('completed', $byDate['2026-12-14']['status']);
        $this->assertSame(0, $history['missed_count']);
        $this->assertSame(3, $history['paused_count']);
    }
}
