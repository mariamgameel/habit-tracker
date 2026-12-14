<?php

namespace App\Services;

use App\Models\AppSetting;
use App\Models\Habit;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

class HabitInsightsService
{
    public function __construct(
        private readonly HabitScheduleService $scheduleService = new HabitScheduleService,
    ) {}

    /**
     * Compute weekly/monthly trends, 12-week activity heatmap, and habit comparison metrics.
     *
     * @param  Collection<int, Habit>  $allHabits
     * @return array<string, mixed>
     */
    public function buildInsights(
        Collection $allHabits,
        ?string $category = null,
        ?int $habitId = null,
        ?CarbonInterface $today = null,
        ?int $weekStartsOn = null,
    ): array {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $preferences = AppSetting::preferences();
        $resolvedWeekStart = $weekStartsOn ?? $preferences[AppSetting::KEY_WEEK_STARTS_ON];

        $availableCategories = $allHabits
            ->pluck('category')
            ->filter(fn ($cat) => is_string($cat) && trim($cat) !== '')
            ->unique()
            ->sort()
            ->values()
            ->all();

        $availableHabits = $allHabits
            ->map(fn (Habit $h) => [
                'id' => $h->id,
                'name' => $h->name,
                'category' => $h->category,
            ])
            ->values()
            ->all();

        $filtered = $allHabits;
        if ($category !== null && $category !== '') {
            $filtered = $filtered->filter(fn (Habit $h) => $h->category === $category)->values();
        }
        if ($habitId !== null) {
            $filtered = $filtered->filter(fn (Habit $h) => $h->id === $habitId)->values();
        }

        // Precompute completion maps once for fast day-by-day aggregation.
        $completionMaps = [];
        foreach ($filtered as $habit) {
            $completionMaps[$habit->id] = $this->scheduleService->completedDateMap($habit);
        }

        $heatmap = $this->buildHeatmap($filtered, $completionMaps, $todayDate, $resolvedWeekStart);
        $weeklyTrend = $this->buildWeeklyTrend($filtered, $completionMaps, $todayDate, $resolvedWeekStart);
        $monthlyTrend = $this->buildMonthlyTrend($filtered, $completionMaps, $todayDate);
        $comparison = $this->buildComparison($filtered, $completionMaps, $todayDate, $resolvedWeekStart);

        $last7 = $this->periodTotals($filtered, $completionMaps, $todayDate->copy()->subDays(6), $todayDate);
        $last30 = $this->periodTotals($filtered, $completionMaps, $todayDate->copy()->subDays(29), $todayDate);

        $totalCompletionsAllTime = 0;
        $activeCount = 0;
        $pausedCount = 0;
        $bestStreak = 0;
        $bestStreakHabit = null;

        foreach ($filtered as $habit) {
            $totalCompletionsAllTime += count($completionMaps[$habit->id]);
            if ($this->scheduleService->isPausedOn($habit, $todayDate)) {
                $pausedCount++;
            } else {
                $activeCount++;
            }

            $streak = $this->scheduleService->currentStreak($habit, $todayDate, $completionMaps[$habit->id], $resolvedWeekStart);
            if ($streak > $bestStreak) {
                $bestStreak = $streak;
                $bestStreakHabit = $habit->name;
            }
        }

        return [
            'filters' => [
                'category' => $category ?: null,
                'habit_id' => $habitId,
            ],
            'availableCategories' => $availableCategories,
            'availableHabits' => $availableHabits,
            'weekStartsOn' => $resolvedWeekStart,
            'dailyGoalPercent' => $preferences[AppSetting::KEY_DAILY_GOAL_PERCENT],
            'overview' => [
                'active_habits' => $activeCount,
                'paused_habits' => $pausedCount,
                'completions_7d' => $last7['completed'],
                'rate_7d' => $last7['rate'],
                'completions_30d' => $last30['completed'],
                'rate_30d' => $last30['rate'],
                'total_completions' => $totalCompletionsAllTime,
                'best_current_streak' => $bestStreak,
                'best_streak_habit' => $bestStreakHabit,
            ],
            'heatmap' => $heatmap,
            'weeklyTrend' => $weeklyTrend,
            'monthlyTrend' => $monthlyTrend,
            'comparison' => $comparison,
        ];
    }

    /**
     * Build a 12-week calendar heatmap aligned to the user's start-of-week preference.
     *
     * @param  Collection<int, Habit>  $habits
     * @param  array<int, array<string, bool>>  $completionMaps
     * @return array<string, mixed>
     */
    private function buildHeatmap(
        Collection $habits,
        array $completionMaps,
        Carbon $todayDate,
        int $weekStartsOn,
    ): array {
        $currentWeekStart = $this->scheduleService->weekStart($todayDate, $weekStartsOn);
        $gridStart = $currentWeekStart->copy()->subWeeks(11);
        $weeks = [];

        $weekdayHeaders = $weekStartsOn === 7
            ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
            : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

        for ($w = 0; $w < 12; $w++) {
            $weekStart = $gridStart->copy()->addWeeks($w);
            $days = [];

            for ($d = 0; $d < 7; $d++) {
                $date = $weekStart->copy()->addDays($d);
                $dateKey = $date->toDateString();
                $isFuture = $date->gt($todayDate);

                $completed = 0;
                $scheduled = 0;

                if (! $isFuture) {
                    foreach ($habits as $habit) {
                        $isCompleted = isset($completionMaps[$habit->id][$dateKey]);
                        if ($isCompleted) {
                            $completed++;
                        }
                        if ($habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
                            if ($isCompleted) {
                                $scheduled++;
                            }
                        } elseif ($this->scheduleService->isScheduledOn($habit, $date)) {
                            $scheduled++;
                        }
                    }
                }

                // For weekly_target-only filters where scheduled == completed on completed days, use count intensity.
                $rate = $scheduled > 0 ? (int) round(($completed / $scheduled) * 100) : 0;
                $level = match (true) {
                    $isFuture || $completed === 0 => 0,
                    $rate >= 100 => 4,
                    $rate >= 67 => 3,
                    $rate >= 34 => 2,
                    default => 1,
                };

                $days[] = [
                    'date' => $dateKey,
                    'formatted_date' => $date->format('D, M j, Y'),
                    'completed' => $completed,
                    'scheduled' => $scheduled,
                    'rate' => $rate,
                    'level' => $level,
                    'is_today' => $date->equalTo($todayDate),
                    'is_future' => $isFuture,
                ];
            }

            $weeks[] = [
                'week_start' => $weekStart->toDateString(),
                'month_label' => $weekStart->day <= 7 ? $weekStart->format('M') : '',
                'days' => $days,
            ];
        }

        return [
            'weekday_headers' => $weekdayHeaders,
            'weeks' => $weeks,
        ];
    }

    /**
     * Build 8-week completion trend bars.
     *
     * @param  Collection<int, Habit>  $habits
     * @param  array<int, array<string, bool>>  $completionMaps
     * @return list<array<string, mixed>>
     */
    private function buildWeeklyTrend(
        Collection $habits,
        array $completionMaps,
        Carbon $todayDate,
        int $weekStartsOn,
    ): array {
        $currentWeekStart = $this->scheduleService->weekStart($todayDate, $weekStartsOn);
        $bars = [];

        for ($i = 7; $i >= 0; $i--) {
            $weekStart = $currentWeekStart->copy()->subWeeks($i);
            $weekEnd = $weekStart->copy()->addDays(6);
            $effectiveEnd = $weekEnd->lt($todayDate) ? $weekEnd : $todayDate;

            $totals = $this->periodTotals($habits, $completionMaps, $weekStart, $effectiveEnd);

            $bars[] = [
                'label' => $weekStart->format('M j'),
                'range_label' => $weekStart->format('M j').' – '.$weekEnd->format('M j'),
                'completed' => $totals['completed'],
                'scheduled' => $totals['scheduled'],
                'rate' => $totals['rate'],
                'is_current' => $i === 0,
            ];
        }

        return $bars;
    }

    /**
     * Build 6-month completion trend bars.
     *
     * @param  Collection<int, Habit>  $habits
     * @param  array<int, array<string, bool>>  $completionMaps
     * @return list<array<string, mixed>>
     */
    private function buildMonthlyTrend(
        Collection $habits,
        array $completionMaps,
        Carbon $todayDate,
    ): array {
        $currentMonthStart = $todayDate->copy()->startOfMonth();
        $bars = [];

        for ($i = 5; $i >= 0; $i--) {
            $monthStart = $currentMonthStart->copy()->subMonths($i);
            $monthEnd = $monthStart->copy()->endOfMonth()->startOfDay();
            $effectiveEnd = $monthEnd->lt($todayDate) ? $monthEnd : $todayDate;

            $totals = $this->periodTotals($habits, $completionMaps, $monthStart, $effectiveEnd);

            $bars[] = [
                'label' => $monthStart->format('M'),
                'full_label' => $monthStart->format('F Y'),
                'completed' => $totals['completed'],
                'scheduled' => $totals['scheduled'],
                'rate' => $totals['rate'],
                'is_current' => $i === 0,
            ];
        }

        return $bars;
    }

    /**
     * Side-by-side comparison metrics for each habit.
     *
     * @param  Collection<int, Habit>  $habits
     * @param  array<int, array<string, bool>>  $completionMaps
     * @return list<array<string, mixed>>
     */
    private function buildComparison(
        Collection $habits,
        array $completionMaps,
        Carbon $todayDate,
        int $weekStartsOn,
    ): array {
        $rows = [];

        foreach ($habits as $habit) {
            $single = collect([$habit]);
            $singleMap = [$habit->id => $completionMaps[$habit->id]];

            $last7 = $this->periodTotals($single, $singleMap, $todayDate->copy()->subDays(6), $todayDate);
            $last30 = $this->periodTotals($single, $singleMap, $todayDate->copy()->subDays(29), $todayDate);

            $rows[] = [
                'id' => $habit->id,
                'name' => $habit->name,
                'category' => $habit->category,
                'schedule_label' => $habit->scheduleLabel(),
                'is_paused' => $this->scheduleService->isPausedOn($habit, $todayDate),
                'completions_7d' => $last7['completed'],
                'completions_30d' => $last30['completed'],
                'rate_30d' => $last30['rate'],
                'current_streak' => $this->scheduleService->currentStreak($habit, $todayDate, $completionMaps[$habit->id], $weekStartsOn),
                'longest_streak' => $this->scheduleService->longestStreak($habit, $todayDate, $completionMaps[$habit->id], $weekStartsOn),
                'streak_unit' => $habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET ? 'weeks' : 'days',
            ];
        }

        return $rows;
    }

    /**
     * Compute completed vs expected counts across an inclusive date range.
     *
     * @param  Collection<int, Habit>  $habits
     * @param  array<int, array<string, bool>>  $completionMaps
     * @return array{completed: int, scheduled: int, rate: int}
     */
    private function periodTotals(
        Collection $habits,
        array $completionMaps,
        Carbon $from,
        Carbon $to,
    ): array {
        $completed = 0;
        $scheduled = 0;

        foreach ($habits as $habit) {
            $map = $completionMaps[$habit->id];

            if ($habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
                $target = max(1, (int) ($habit->weekly_target ?? 1));
                $activeDays = 0;
                $cursor = $from->copy();

                while ($cursor->lte($to)) {
                    if (isset($map[$cursor->toDateString()])) {
                        $completed++;
                    }
                    if ($this->scheduleService->isScheduledOn($habit, $cursor)) {
                        $activeDays++;
                    }
                    $cursor->addDay();
                }

                if ($activeDays > 0) {
                    // Pro-rate weekly target cleanly over the active days in the range.
                    $expected = (int) max(1, round(($activeDays / 7) * $target));
                    $scheduled += $expected;
                }

                continue;
            }

            $cursor = $from->copy();
            while ($cursor->lte($to)) {
                $dateKey = $cursor->toDateString();
                if ($this->scheduleService->isScheduledOn($habit, $cursor)) {
                    $scheduled++;
                    if (isset($map[$dateKey])) {
                        $completed++;
                    }
                }
                $cursor->addDay();
            }
        }

        $rate = $scheduled > 0 ? min(100, (int) round(($completed / $scheduled) * 100)) : 0;

        return [
            'completed' => $completed,
            'scheduled' => $scheduled,
            'rate' => $rate,
        ];
    }
}
