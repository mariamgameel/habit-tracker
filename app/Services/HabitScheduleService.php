<?php

namespace App\Services;

use App\Models\AppSetting;
use App\Models\Habit;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

class HabitScheduleService
{
    /**
     * Resolve the start of the week containing $date based on preference (1 = Mon, 7 = Sun).
     */
    public function weekStart(CarbonInterface $date, ?int $weekStartsOn = null): Carbon
    {
        $startDay = $weekStartsOn ?? AppSetting::preferences()[AppSetting::KEY_WEEK_STARTS_ON];
        $day = Carbon::instance($date)->startOfDay();

        return $startDay === 7
            ? $day->copy()->startOfWeek(Carbon::SUNDAY)
            : $day->copy()->startOfWeek(Carbon::MONDAY);
    }

    /**
     * Determine whether a habit was paused on the given calendar date.
     */
    public function isPausedOn(Habit $habit, CarbonInterface $date): bool
    {
        $dateString = $date->toDateString();

        $pauses = $habit->relationLoaded('pauses')
            ? $habit->pauses
            : $habit->pauses()->get(['paused_from', 'resumed_at']);

        foreach ($pauses as $pause) {
            if ($pause->paused_from && $dateString >= $pause->paused_from) {
                if ($pause->resumed_at === null || $dateString < $pause->resumed_at) {
                    return true;
                }
            }
        }

        // Fallback if paused_at is set directly without a HabitPause record.
        if ($habit->paused_at !== null && $dateString >= $habit->paused_at) {
            return true;
        }

        return false;
    }

    /**
     * Pause a habit starting today without losing completion history.
     */
    public function pauseHabit(Habit $habit, ?CarbonInterface $today = null): void
    {
        if ($habit->isPaused()) {
            return;
        }

        $todayString = ($today ? Carbon::instance($today) : Carbon::today())->toDateString();

        $habit->update(['paused_at' => $todayString]);

        $hasOpenPause = $habit->pauses()->whereNull('resumed_at')->exists();
        if (! $hasOpenPause) {
            $habit->pauses()->create([
                'paused_from' => $todayString,
                'resumed_at' => null,
            ]);
        }
    }

    /**
     * Resume a paused habit starting today.
     */
    public function resumeHabit(Habit $habit, ?CarbonInterface $today = null): void
    {
        if (! $habit->isPaused()) {
            return;
        }

        $todayString = ($today ? Carbon::instance($today) : Carbon::today())->toDateString();

        $openPauses = $habit->pauses()->whereNull('resumed_at')->get();
        foreach ($openPauses as $pause) {
            if ($pause->paused_from >= $todayString) {
                // Paused and resumed on the same day -> remove zero-length pause.
                $pause->delete();
            } else {
                $pause->update(['resumed_at' => $todayString]);
            }
        }

        $habit->update(['paused_at' => null]);
    }

    /**
     * Determine whether a habit is scheduled/active on the given date.
     */
    public function isScheduledOn(Habit $habit, CarbonInterface $date): bool
    {
        $target = Carbon::instance($date)->startOfDay();
        $start = $habit->start_date->copy()->startOfDay();

        if ($target->lt($start)) {
            return false;
        }

        if ($this->isPausedOn($habit, $target)) {
            return false;
        }

        if ($habit->schedule_type === Habit::SCHEDULE_DAILY || $habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
            return true;
        }

        return in_array($target->dayOfWeekIso, $habit->normalizedScheduleDays(), true);
    }

    /**
     * Check whether the habit's base recurrence matches a date (ignoring pause state).
     */
    public function matchesRecurrenceOn(Habit $habit, CarbonInterface $date): bool
    {
        $target = Carbon::instance($date)->startOfDay();
        $start = $habit->start_date->copy()->startOfDay();

        if ($target->lt($start)) {
            return false;
        }

        if ($habit->schedule_type === Habit::SCHEDULE_DAILY || $habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
            return true;
        }

        return in_array($target->dayOfWeekIso, $habit->normalizedScheduleDays(), true);
    }

    /**
     * Build a fast lookup map of completed date strings ('Y-m-d' => true).
     *
     * @return array<string, bool>
     */
    public function completedDateMap(Habit $habit): array
    {
        $completions = $habit->relationLoaded('completions')
            ? $habit->completions
            : $habit->completions()->get(['completed_date', 'note']);

        $map = [];
        foreach ($completions as $completion) {
            if ($completion->completed_date) {
                $map[(string) $completion->completed_date] = true;
            }
        }

        return $map;
    }

    /**
     * Build a lookup map of completion notes ('Y-m-d' => ?string).
     *
     * @return array<string, string|null>
     */
    public function completionNoteMap(Habit $habit): array
    {
        $completions = $habit->relationLoaded('completions')
            ? $habit->completions
            : $habit->completions()->get(['completed_date', 'note']);

        $map = [];
        foreach ($completions as $completion) {
            if ($completion->completed_date) {
                $map[(string) $completion->completed_date] = $completion->note;
            }
        }

        return $map;
    }

    /**
     * Determine whether a habit was completed on the given date.
     *
     * @param  array<string, bool>|null  $completedMap
     */
    public function isCompletedOn(Habit $habit, CarbonInterface $date, ?array $completedMap = null): bool
    {
        $map = $completedMap ?? $this->completedDateMap($habit);

        return isset($map[$date->toDateString()]);
    }

    /**
     * Count completions within an inclusive date range.
     *
     * @param  array<string, bool>  $completedMap
     */
    public function countCompletionsInRange(CarbonInterface $from, CarbonInterface $to, array $completedMap): int
    {
        $count = 0;
        $cursor = Carbon::instance($from)->startOfDay();
        $end = Carbon::instance($to)->startOfDay();

        while ($cursor->lte($end)) {
            if (isset($completedMap[$cursor->toDateString()])) {
                $count++;
            }
            $cursor->addDay();
        }

        return $count;
    }

    /**
     * Weekly target progress for the week containing $today (or null for non-weekly_target habits).
     *
     * @param  array<string, bool>|null  $completedMap
     * @return array{completed: int, target: int, remaining: int, goal_met: bool, week_start: string, week_end: string}|null
     */
    public function weeklyProgress(
        Habit $habit,
        ?CarbonInterface $today = null,
        ?array $completedMap = null,
        ?int $weekStartsOn = null,
    ): ?array {
        if ($habit->schedule_type !== Habit::SCHEDULE_WEEKLY_TARGET) {
            return null;
        }

        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $map = $completedMap ?? $this->completedDateMap($habit);
        $weekStart = $this->weekStart($todayDate, $weekStartsOn);
        $weekEnd = $weekStart->copy()->addDays(6);

        $target = max(1, (int) ($habit->weekly_target ?? 1));
        $completed = $this->countCompletionsInRange($weekStart, $weekEnd, $map);

        return [
            'completed' => $completed,
            'target' => $target,
            'remaining' => max(0, $target - $completed),
            'goal_met' => $completed >= $target,
            'week_start' => $weekStart->toDateString(),
            'week_end' => $weekEnd->toDateString(),
        ];
    }

    /**
     * Calculate the current streak.
     *
     * - For daily/weekday habits: consecutive scheduled days completed (skipping unscheduled & paused days).
     * - For weekly_target habits: consecutive weeks meeting the weekly completion target (skipping fully paused weeks).
     *
     * @param  array<string, bool>|null  $completedMap
     */
    public function currentStreak(
        Habit $habit,
        ?CarbonInterface $today = null,
        ?array $completedMap = null,
        ?int $weekStartsOn = null,
    ): int {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $startDate = $habit->start_date->copy()->startOfDay();

        if ($todayDate->lt($startDate)) {
            return 0;
        }

        $map = $completedMap ?? $this->completedDateMap($habit);

        if ($habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
            return $this->currentWeeklyTargetStreak($habit, $todayDate, $map, $weekStartsOn);
        }

        $scheduledToday = $this->isScheduledOn($habit, $todayDate);
        $completedToday = isset($map[$todayDate->toDateString()]);

        $cursor = ($scheduledToday && $completedToday)
            ? $todayDate->copy()
            : $todayDate->copy()->subDay();

        $streak = 0;

        while ($cursor->gte($startDate)) {
            if (! $this->isScheduledOn($habit, $cursor)) {
                $cursor->subDay();

                continue;
            }

            if (isset($map[$cursor->toDateString()])) {
                $streak++;
                $cursor->subDay();
            } else {
                break;
            }
        }

        return $streak;
    }

    /**
     * Calculate the longest streak from start_date through today.
     *
     * @param  array<string, bool>|null  $completedMap
     */
    public function longestStreak(
        Habit $habit,
        ?CarbonInterface $today = null,
        ?array $completedMap = null,
        ?int $weekStartsOn = null,
    ): int {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $startDate = $habit->start_date->copy()->startOfDay();

        if ($todayDate->lt($startDate)) {
            return 0;
        }

        $map = $completedMap ?? $this->completedDateMap($habit);

        if ($habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
            return $this->longestWeeklyTargetStreak($habit, $todayDate, $map, $weekStartsOn);
        }

        $longest = 0;
        $running = 0;
        $cursor = $startDate->copy();

        while ($cursor->lte($todayDate)) {
            if (! $this->isScheduledOn($habit, $cursor)) {
                $cursor->addDay();

                continue;
            }

            if (isset($map[$cursor->toDateString()])) {
                $running++;
                if ($running > $longest) {
                    $longest = $running;
                }
            } else {
                $running = 0;
            }

            $cursor->addDay();
        }

        return $longest;
    }

    /**
     * Compute the daily summary across a collection of habits.
     *
     * - Paused habits and future-start habits are excluded.
     * - Weekly-target habits count toward today if completed today OR still needing completions this week.
     *
     * @param  Collection<int, Habit>  $habits
     * @return array{date: string, formatted_date: string, completed: int, total: int, percentage: int, daily_goal_percent: int, goal_met: bool}
     */
    public function dailySummary(
        Collection $habits,
        ?CarbonInterface $today = null,
        ?int $weekStartsOn = null,
    ): array {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $preferences = AppSetting::preferences();
        $resolvedWeekStart = $weekStartsOn ?? $preferences[AppSetting::KEY_WEEK_STARTS_ON];
        $dailyGoalPercent = $preferences[AppSetting::KEY_DAILY_GOAL_PERCENT];

        $total = 0;
        $completed = 0;

        foreach ($habits as $habit) {
            if (! $this->isScheduledOn($habit, $todayDate)) {
                continue;
            }

            $map = $this->completedDateMap($habit);
            $completedToday = isset($map[$todayDate->toDateString()]);

            if ($habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET) {
                $progress = $this->weeklyProgress($habit, $todayDate, $map, $resolvedWeekStart);
                // If the weekly goal was already reached on an earlier day this week, don't count it as remaining today.
                if (! $completedToday && $progress !== null && $progress['goal_met']) {
                    continue;
                }
            }

            $total++;

            if ($completedToday) {
                $completed++;
            }
        }

        $percentage = $total > 0 ? (int) round(($completed / $total) * 100) : 0;

        return [
            'date' => $todayDate->toDateString(),
            'formatted_date' => $todayDate->format('l, F j, Y'),
            'completed' => $completed,
            'total' => $total,
            'percentage' => $percentage,
            'daily_goal_percent' => $dailyGoalPercent,
            'goal_met' => $total > 0 && $percentage >= $dailyGoalPercent,
        ];
    }

    /**
     * Build the history list for a specific year and month, respecting pauses, notes, and weekly targets.
     *
     * @return array<string, mixed>
     */
    public function monthlyHistory(
        Habit $habit,
        int $year,
        int $month,
        ?CarbonInterface $today = null,
        ?int $weekStartsOn = null,
    ): array {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $monthStart = Carbon::create($year, $month, 1)->startOfDay();
        $monthEnd = $monthStart->copy()->endOfMonth()->startOfDay();
        $prev = $monthStart->copy()->subMonth();
        $next = $monthStart->copy()->addMonth();

        $map = $this->completedDateMap($habit);
        $noteMap = $this->completionNoteMap($habit);
        $isWeeklyTarget = $habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET;

        $days = [];
        $completedCount = 0;
        $missedCount = 0;
        $pendingCount = 0;
        $upcomingCount = 0;
        $pausedCount = 0;

        $cursor = $monthStart->copy();

        while ($cursor->lte($monthEnd)) {
            if ($this->matchesRecurrenceOn($habit, $cursor)) {
                $dateKey = $cursor->toDateString();
                $isToday = $cursor->equalTo($todayDate);
                $isPaused = $this->isPausedOn($habit, $cursor);
                $isCompleted = isset($map[$dateKey]);

                if ($isWeeklyTarget) {
                    // For weekly_target habits, list completed days, paused days, and today (pending) so non-completed days aren't falsely flagged as "missed".
                    if ($isCompleted) {
                        $status = 'completed';
                        $completedCount++;
                    } elseif ($isPaused) {
                        $status = 'paused';
                        $pausedCount++;
                    } elseif ($isToday) {
                        $status = 'pending';
                        $pendingCount++;
                    } else {
                        $cursor->addDay();

                        continue;
                    }
                } else {
                    if ($isCompleted) {
                        $status = 'completed';
                        $completedCount++;
                    } elseif ($isPaused) {
                        $status = 'paused';
                        $pausedCount++;
                    } elseif ($isToday) {
                        $status = 'pending';
                        $pendingCount++;
                    } elseif ($cursor->lt($todayDate)) {
                        $status = 'missed';
                        $missedCount++;
                    } else {
                        $status = 'upcoming';
                        $upcomingCount++;
                    }
                }

                $days[] = [
                    'date' => $dateKey,
                    'day_number' => $cursor->day,
                    'weekday' => $cursor->format('D'),
                    'formatted_date' => $cursor->format('D, M j, Y'),
                    'status' => $status,
                    'is_today' => $isToday,
                    'note' => $noteMap[$dateKey] ?? null,
                ];
            }

            $cursor->addDay();
        }

        $weeklySummaries = $isWeeklyTarget
            ? $this->buildMonthWeeklySummaries($habit, $monthStart, $monthEnd, $todayDate, $map, $weekStartsOn)
            : [];

        if ($isWeeklyTarget) {
            $decidedWeeks = collect($weeklySummaries)->filter(fn (array $w) => ! $w['is_paused'] && ($w['goal_met'] || ! $w['is_current_week'] && ! $w['is_future']));
            $metWeeks = $decidedWeeks->where('goal_met', true)->count();
            $completionRate = $decidedWeeks->count() > 0
                ? (int) round(($metWeeks / $decidedWeeks->count()) * 100)
                : null;
        } else {
            $decidedDays = $completedCount + $missedCount;
            $completionRate = $decidedDays > 0
                ? (int) round(($completedCount / $decidedDays) * 100)
                : null;
        }

        return [
            'year' => $monthStart->year,
            'month' => $monthStart->month,
            'month_label' => $monthStart->format('F Y'),
            'prev_year' => $prev->year,
            'prev_month' => $prev->month,
            'next_year' => $next->year,
            'next_month' => $next->month,
            'is_current_month' => $monthStart->year === $todayDate->year && $monthStart->month === $todayDate->month,
            'completed_count' => $completedCount,
            'missed_count' => $missedCount,
            'pending_count' => $pendingCount,
            'upcoming_count' => $upcomingCount,
            'paused_count' => $pausedCount,
            'completion_rate' => $completionRate,
            'weekly_summaries' => $weeklySummaries,
            'days' => $days,
        ];
    }

    /**
     * Format a habit for the Inertia frontend.
     *
     * @return array<string, mixed>
     */
    public function toCardData(
        Habit $habit,
        ?CarbonInterface $today = null,
        ?int $weekStartsOn = null,
    ): array {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $map = $this->completedDateMap($habit);
        $noteMap = $this->completionNoteMap($habit);

        $isPaused = $this->isPausedOn($habit, $todayDate);
        $scheduledToday = $this->isScheduledOn($habit, $todayDate);
        $completedToday = isset($map[$todayDate->toDateString()]);
        $startsInFuture = $habit->start_date->copy()->startOfDay()->gt($todayDate);
        $weeklyProgress = $this->weeklyProgress($habit, $todayDate, $map, $weekStartsOn);

        $reminder = $habit->relationLoaded('reminder')
            ? $habit->reminder
            : $habit->reminder()->first();

        return [
            'id' => $habit->id,
            'name' => $habit->name,
            'description' => $habit->description,
            'category' => $habit->category,
            'schedule_type' => $habit->schedule_type,
            'schedule_days' => $habit->normalizedScheduleDays(),
            'weekly_target' => $habit->weekly_target,
            'schedule_label' => $habit->scheduleLabel(),
            'start_date' => $habit->start_date->toDateString(),
            'start_date_formatted' => $habit->start_date->format('M j, Y'),
            'is_paused' => $isPaused,
            'paused_at' => $habit->paused_at,
            'scheduled_today' => $scheduledToday,
            'completed_today' => $completedToday,
            'today_note' => $noteMap[$todayDate->toDateString()] ?? null,
            'starts_in_future' => $startsInFuture,
            'weekly_progress' => $weeklyProgress,
            'streak_unit' => $habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET ? 'weeks' : 'days',
            'current_streak' => $this->currentStreak($habit, $todayDate, $map, $weekStartsOn),
            'longest_streak' => $this->longestStreak($habit, $todayDate, $map, $weekStartsOn),
            'total_completions' => count($map),
            'reminder' => $reminder ? [
                'id' => $reminder->id,
                'reminder_time' => $reminder->reminder_time,
                'formatted_time' => $reminder->formattedTime(),
                'repeat_type' => $reminder->repeat_type,
                'repeat_days' => $reminder->normalizedRepeatDays(),
                'repeat_label' => $reminder->repeatLabel(),
                'enabled' => $reminder->enabled,
                'timezone' => $reminder->timezone,
                'snoozed_until' => $reminder->snoozed_until?->setTimezone($reminder->resolvedTimezone())->format('g:i A'),
            ] : null,
        ];
    }

    /**
     * @param  array<string, bool>  $completedMap
     */
    private function currentWeeklyTargetStreak(
        Habit $habit,
        Carbon $todayDate,
        array $completedMap,
        ?int $weekStartsOn,
    ): int {
        $target = max(1, (int) ($habit->weekly_target ?? 1));
        $currentWeekStart = $this->weekStart($todayDate, $weekStartsOn);
        $firstWeekStart = $this->weekStart($habit->start_date, $weekStartsOn);

        $currentWeekCount = $this->countCompletionsInRange(
            $currentWeekStart,
            $currentWeekStart->copy()->addDays(6),
            $completedMap,
        );

        $cursor = $currentWeekCount >= $target
            ? $currentWeekStart->copy()
            : $currentWeekStart->copy()->subWeek();

        $streak = 0;

        while ($cursor->gte($firstWeekStart)) {
            $weekEnd = $cursor->copy()->addDays(6);

            if ($this->isWholeWeekPaused($habit, $cursor, $weekEnd, $todayDate)) {
                $cursor->subWeek();

                continue;
            }

            $count = $this->countCompletionsInRange($cursor, $weekEnd, $completedMap);

            if ($count >= $target) {
                $streak++;
                $cursor->subWeek();
            } else {
                break;
            }
        }

        return $streak;
    }

    /**
     * @param  array<string, bool>  $completedMap
     */
    private function longestWeeklyTargetStreak(
        Habit $habit,
        Carbon $todayDate,
        array $completedMap,
        ?int $weekStartsOn,
    ): int {
        $target = max(1, (int) ($habit->weekly_target ?? 1));
        $currentWeekStart = $this->weekStart($todayDate, $weekStartsOn);
        $cursor = $this->weekStart($habit->start_date, $weekStartsOn);

        $longest = 0;
        $running = 0;

        while ($cursor->lte($currentWeekStart)) {
            $weekEnd = $cursor->copy()->addDays(6);

            if ($this->isWholeWeekPaused($habit, $cursor, $weekEnd, $todayDate)) {
                $cursor->addWeek();

                continue;
            }

            $count = $this->countCompletionsInRange($cursor, $weekEnd, $completedMap);

            if ($count >= $target) {
                $running++;
                if ($running > $longest) {
                    $longest = $running;
                }
            } else {
                $running = 0;
            }

            $cursor->addWeek();
        }

        return $longest;
    }

    private function isWholeWeekPaused(Habit $habit, Carbon $weekStart, Carbon $weekEnd, Carbon $todayDate): bool
    {
        $effectiveStart = $weekStart->gt($habit->start_date->copy()->startOfDay())
            ? $weekStart->copy()
            : $habit->start_date->copy()->startOfDay();
        $effectiveEnd = $weekEnd->lt($todayDate) ? $weekEnd->copy() : $todayDate->copy();

        if ($effectiveStart->gt($effectiveEnd)) {
            return false;
        }

        $cursor = $effectiveStart->copy();
        while ($cursor->lte($effectiveEnd)) {
            if (! $this->isPausedOn($habit, $cursor)) {
                return false;
            }
            $cursor->addDay();
        }

        return true;
    }

    /**
     * @param  array<string, bool>  $completedMap
     * @return list<array<string, mixed>>
     */
    private function buildMonthWeeklySummaries(
        Habit $habit,
        Carbon $monthStart,
        Carbon $monthEnd,
        Carbon $todayDate,
        array $completedMap,
        ?int $weekStartsOn,
    ): array {
        $target = max(1, (int) ($habit->weekly_target ?? 1));
        $habitStart = $habit->start_date->copy()->startOfDay();
        $currentWeekStart = $this->weekStart($todayDate, $weekStartsOn);

        $cursor = $this->weekStart($monthStart, $weekStartsOn);
        $summaries = [];

        while ($cursor->lte($monthEnd)) {
            $weekEnd = $cursor->copy()->addDays(6);

            if ($weekEnd->gte($habitStart)) {
                $completed = $this->countCompletionsInRange($cursor, $weekEnd, $completedMap);
                $isFuture = $cursor->gt($todayDate);
                $isCurrentWeek = $cursor->equalTo($currentWeekStart);
                $isPaused = ! $isFuture && $this->isWholeWeekPaused($habit, $cursor, $weekEnd, $todayDate);

                $summaries[] = [
                    'week_start' => $cursor->toDateString(),
                    'week_end' => $weekEnd->toDateString(),
                    'week_label' => $cursor->format('M j').' – '.$weekEnd->format('M j'),
                    'completed' => $completed,
                    'target' => $target,
                    'goal_met' => $completed >= $target,
                    'is_current_week' => $isCurrentWeek,
                    'is_future' => $isFuture,
                    'is_paused' => $isPaused,
                ];
            }

            $cursor->addWeek();
        }

        return $summaries;
    }
}
