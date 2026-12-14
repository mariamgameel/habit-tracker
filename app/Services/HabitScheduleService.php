<?php

namespace App\Services;

use App\Models\Habit;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

class HabitScheduleService
{
    /**
     * Determine whether a habit is scheduled on the given date.
     */
    public function isScheduledOn(Habit $habit, CarbonInterface $date): bool
    {
        $target = Carbon::instance($date)->startOfDay();
        $start = $habit->start_date->copy()->startOfDay();

        if ($target->lt($start)) {
            return false;
        }

        if ($habit->schedule_type === Habit::SCHEDULE_DAILY) {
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
            : $habit->completions()->get(['completed_date']);

        $map = [];
        foreach ($completions as $completion) {
            if ($completion->completed_date) {
                $map[(string) $completion->completed_date] = true;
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
     * Calculate the current streak of consecutive scheduled days completed.
     *
     * - Unscheduled days are skipped and do not break the streak.
     * - A missed scheduled day before today breaks the streak.
     * - If today is scheduled and not yet completed, the streak still counts
     *   consecutive scheduled days up through yesterday so it doesn't reset
     *   prematurely before the day is over.
     *
     * @param  array<string, bool>|null  $completedMap
     */
    public function currentStreak(Habit $habit, ?CarbonInterface $today = null, ?array $completedMap = null): int
    {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $startDate = $habit->start_date->copy()->startOfDay();

        if ($todayDate->lt($startDate)) {
            return 0;
        }

        $map = $completedMap ?? $this->completedDateMap($habit);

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
     * Calculate the longest streak of consecutive scheduled days completed
     * from the habit's start_date through today.
     *
     * @param  array<string, bool>|null  $completedMap
     */
    public function longestStreak(Habit $habit, ?CarbonInterface $today = null, ?array $completedMap = null): int
    {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $startDate = $habit->start_date->copy()->startOfDay();

        if ($todayDate->lt($startDate)) {
            return 0;
        }

        $map = $completedMap ?? $this->completedDateMap($habit);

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
     * @param  Collection<int, Habit>  $habits
     * @return array{date: string, formatted_date: string, completed: int, total: int, percentage: int}
     */
    public function dailySummary(Collection $habits, ?CarbonInterface $today = null): array
    {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $total = 0;
        $completed = 0;

        foreach ($habits as $habit) {
            if (! $this->isScheduledOn($habit, $todayDate)) {
                continue;
            }

            $total++;

            if ($this->isCompletedOn($habit, $todayDate)) {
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
        ];
    }

    /**
     * Build the scheduled-day history list for a specific year and month.
     *
     * @return array{
     *     year: int,
     *     month: int,
     *     month_label: string,
     *     prev_year: int,
     *     prev_month: int,
     *     next_year: int,
     *     next_month: int,
     *     is_current_month: bool,
     *     completed_count: int,
     *     missed_count: int,
     *     pending_count: int,
     *     upcoming_count: int,
     *     completion_rate: int|null,
     *     days: list<array{
     *         date: string,
     *         day_number: int,
     *         weekday: string,
     *         formatted_date: string,
     *         status: string,
     *         is_today: bool
     *     }>
     * }
     */
    public function monthlyHistory(Habit $habit, int $year, int $month, ?CarbonInterface $today = null): array
    {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $monthStart = Carbon::create($year, $month, 1)->startOfDay();
        $monthEnd = $monthStart->copy()->endOfMonth()->startOfDay();
        $prev = $monthStart->copy()->subMonth();
        $next = $monthStart->copy()->addMonth();

        $map = $this->completedDateMap($habit);

        $days = [];
        $completedCount = 0;
        $missedCount = 0;
        $pendingCount = 0;
        $upcomingCount = 0;

        $cursor = $monthStart->copy();

        while ($cursor->lte($monthEnd)) {
            if ($this->isScheduledOn($habit, $cursor)) {
                $dateKey = $cursor->toDateString();
                $isToday = $cursor->equalTo($todayDate);

                if (isset($map[$dateKey])) {
                    $status = 'completed';
                    $completedCount++;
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

                $days[] = [
                    'date' => $dateKey,
                    'day_number' => $cursor->day,
                    'weekday' => $cursor->format('D'),
                    'formatted_date' => $cursor->format('D, M j, Y'),
                    'status' => $status,
                    'is_today' => $isToday,
                ];
            }

            $cursor->addDay();
        }

        // Order most recent first within the month for easy scanning, or chronological?
        // Chronological (day 1 -> end) matches a calendar/month timeline naturally.
        $decidedDays = $completedCount + $missedCount;
        $completionRate = $decidedDays > 0
            ? (int) round(($completedCount / $decidedDays) * 100)
            : null;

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
            'completion_rate' => $completionRate,
            'days' => $days,
        ];
    }

    /**
     * Format a habit for the Inertia frontend.
     *
     * @return array<string, mixed>
     */
    public function toCardData(Habit $habit, ?CarbonInterface $today = null): array
    {
        $todayDate = ($today ? Carbon::instance($today) : Carbon::today())->startOfDay();
        $map = $this->completedDateMap($habit);

        $scheduledToday = $this->isScheduledOn($habit, $todayDate);
        $completedToday = isset($map[$todayDate->toDateString()]);
        $startsInFuture = $habit->start_date->copy()->startOfDay()->gt($todayDate);

        $reminder = $habit->relationLoaded('reminder')
            ? $habit->reminder
            : $habit->reminder()->first();

        return [
            'id' => $habit->id,
            'name' => $habit->name,
            'description' => $habit->description,
            'schedule_type' => $habit->schedule_type,
            'schedule_days' => $habit->normalizedScheduleDays(),
            'schedule_label' => $habit->scheduleLabel(),
            'start_date' => $habit->start_date->toDateString(),
            'start_date_formatted' => $habit->start_date->format('M j, Y'),
            'scheduled_today' => $scheduledToday,
            'completed_today' => $completedToday,
            'starts_in_future' => $startsInFuture,
            'current_streak' => $this->currentStreak($habit, $todayDate, $map),
            'longest_streak' => $this->longestStreak($habit, $todayDate, $map),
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
            ] : null,
        ];
    }
}
