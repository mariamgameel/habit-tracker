<?php

namespace Tests\Unit;

use App\Models\Habit;
use App\Services\HabitScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HabitScheduleServiceTest extends TestCase
{
    use RefreshDatabase;

    private HabitScheduleService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new HabitScheduleService;
    }

    public function test_daily_and_weekday_scheduling_respects_start_date(): void
    {
        // 2026-12-14 is a Monday (ISO day 1)
        $daily = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-14',
        ]);

        $mwf = Habit::create([
            'name' => 'Gym',
            'schedule_type' => Habit::SCHEDULE_WEEKDAYS,
            'schedule_days' => [1, 3, 5], // Mon, Wed, Fri
            'start_date' => '2026-12-14',
        ]);

        // Before start date -> never scheduled
        $this->assertFalse($this->service->isScheduledOn($daily, Carbon::parse('2026-12-13')));
        $this->assertFalse($this->service->isScheduledOn($mwf, Carbon::parse('2026-12-13')));

        // Monday -> both scheduled
        $this->assertTrue($this->service->isScheduledOn($daily, Carbon::parse('2026-12-14')));
        $this->assertTrue($this->service->isScheduledOn($mwf, Carbon::parse('2026-12-14')));

        // Tuesday -> daily yes, MWF no
        $this->assertTrue($this->service->isScheduledOn($daily, Carbon::parse('2026-12-15')));
        $this->assertFalse($this->service->isScheduledOn($mwf, Carbon::parse('2026-12-15')));

        // Wednesday -> both yes
        $this->assertTrue($this->service->isScheduledOn($mwf, Carbon::parse('2026-12-16')));
    }

    public function test_streaks_skip_unscheduled_days_and_break_on_missed_scheduled_days(): void
    {
        // Mon Dec 7 -> Mon Dec 14 (Mon/Wed/Fri schedule)
        $habit = Habit::create([
            'name' => 'Go for a walk',
            'schedule_type' => Habit::SCHEDULE_WEEKDAYS,
            'schedule_days' => [1, 3, 5],
            'start_date' => '2026-12-07',
        ]);

        // Complete Mon Dec 7, Wed Dec 9, Fri Dec 11
        foreach (['2026-12-07', '2026-12-09', '2026-12-11'] as $date) {
            $habit->completions()->create(['completed_date' => $date]);
        }

        $habit->load('completions');

        // On Saturday Dec 12 (unscheduled), streak should still be 3
        $this->assertSame(3, $this->service->currentStreak($habit, Carbon::parse('2026-12-12')));

        // On Monday Dec 14 before completing today, active streak up through Friday is still 3
        $this->assertSame(3, $this->service->currentStreak($habit, Carbon::parse('2026-12-14')));

        // Complete Monday Dec 14 -> streak becomes 4
        $habit->completions()->create(['completed_date' => '2026-12-14']);
        $habit->load('completions');
        $this->assertSame(4, $this->service->currentStreak($habit, Carbon::parse('2026-12-14')));

        // Skip Wednesday Dec 16, check on Friday Dec 18 -> missed Wed broke the streak
        $this->assertSame(0, $this->service->currentStreak($habit, Carbon::parse('2026-12-18')));

        // Complete Friday Dec 18 -> current streak is 1, longest streak remains 4
        $habit->completions()->create(['completed_date' => '2026-12-18']);
        $habit->load('completions');
        $this->assertSame(1, $this->service->currentStreak($habit, Carbon::parse('2026-12-18')));
        $this->assertSame(4, $this->service->longestStreak($habit, Carbon::parse('2026-12-18')));
    }

    public function test_daily_summary_counts_only_habits_scheduled_today(): void
    {
        $today = Carbon::parse('2026-12-14'); // Monday

        $h1 = Habit::create([
            'name' => 'Drink water',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-01',
        ]);
        $h1->completions()->create(['completed_date' => '2026-12-14']);

        $h2 = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_WEEKDAYS,
            'schedule_days' => [1, 3, 5], // Monday included
            'start_date' => '2026-12-01',
        ]);

        $h3 = Habit::create([
            'name' => 'Weekend run',
            'schedule_type' => Habit::SCHEDULE_WEEKDAYS,
            'schedule_days' => [6, 7], // Sat/Sun only -> NOT scheduled Monday
            'start_date' => '2026-12-01',
        ]);

        $habits = Habit::with('completions')->get();
        $summary = $this->service->dailySummary($habits, $today);

        $this->assertSame(1, $summary['completed']);
        $this->assertSame(2, $summary['total']);
        $this->assertSame(50, $summary['percentage']);
    }

    public function test_monthly_history_marks_completed_missed_pending_and_upcoming_days(): void
    {
        $today = Carbon::parse('2026-12-14'); // Monday

        $habit = Habit::create([
            'name' => 'Journal',
            'schedule_type' => Habit::SCHEDULE_WEEKDAYS,
            'schedule_days' => [1, 3, 5], // Mon, Wed, Fri
            'start_date' => '2026-12-07',
        ]);

        $habit->completions()->create(['completed_date' => '2026-12-07']); // Mon - completed
        // Wed Dec 9 -> missed
        $habit->completions()->create(['completed_date' => '2026-12-11']); // Fri - completed
        // Mon Dec 14 -> pending (today)
        // Wed Dec 16+ -> upcoming

        $habit->load('completions');
        $history = $this->service->monthlyHistory($habit, 2026, 12, $today);

        $byDate = collect($history['days'])->keyBy('date');

        $this->assertArrayNotHasKey('2026-12-04', $byDate); // Before start_date
        $this->assertArrayNotHasKey('2026-12-08', $byDate); // Unscheduled Tuesday
        $this->assertSame('completed', $byDate['2026-12-07']['status']);
        $this->assertSame('missed', $byDate['2026-12-09']['status']);
        $this->assertSame('completed', $byDate['2026-12-11']['status']);
        $this->assertSame('pending', $byDate['2026-12-14']['status']);
        $this->assertSame('upcoming', $byDate['2026-12-16']['status']);

        $this->assertSame(2, $history['completed_count']);
        $this->assertSame(1, $history['missed_count']);
        $this->assertSame(1, $history['pending_count']);
        $this->assertSame(67, $history['completion_rate']);
    }
}
