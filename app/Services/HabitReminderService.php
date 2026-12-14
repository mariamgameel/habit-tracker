<?php

namespace App\Services;

use App\Models\Habit;
use App\Models\HabitReminder;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Native\Desktop\Facades\Notification;

class HabitReminderService
{
    public function __construct(
        private readonly HabitScheduleService $scheduleService = new HabitScheduleService,
    ) {}

    /**
     * Format a friendly desktop notification prompt, e.g. "Time to read 10 pages."
     */
    public function buildPrompt(Habit $habit): string
    {
        $name = rtrim(trim($habit->name), '.!?');

        if ($name === '') {
            return 'Time to complete your habit.';
        }

        $first = mb_substr($name, 0, 1);
        $second = mb_substr($name, 1, 1);

        if ($second === '' || mb_strtolower($second) === $second) {
            $name = mb_strtolower($first).mb_substr($name, 1);
        }

        return "Time to {$name}.";
    }

    /**
     * Determine whether a reminder should trigger at the given instant.
     */
    public function isDueAt(HabitReminder $reminder, ?CarbonInterface $now = null): bool
    {
        if (! $reminder->enabled) {
            return false;
        }

        $habit = $reminder->relationLoaded('habit')
            ? $reminder->habit
            : $reminder->habit()->first();

        if (! $habit) {
            return false;
        }

        $referenceNow = $now ? Carbon::instance($now) : Carbon::now();
        $localNow = $referenceNow->copy()->setTimezone($reminder->resolvedTimezone());
        $todayString = $localNow->toDateString();

        // Don't remind before the habit's calendar start date or while paused.
        if ($todayString < $habit->start_date->toDateString()) {
            return false;
        }

        if ($this->scheduleService->isPausedOn($habit, $localNow)) {
            return false;
        }

        // Skip if the habit is already completed today.
        if ($this->isHabitCompletedOnDate($habit, $todayString)) {
            return false;
        }

        // Handle active snooze first.
        if ($reminder->snoozed_until !== null) {
            return $referenceNow->gte($reminder->snoozed_until);
        }

        // Check repeat weekday rule.
        if (
            $reminder->repeat_type === HabitReminder::REPEAT_WEEKDAYS
            && ! in_array($localNow->dayOfWeekIso, $reminder->normalizedRepeatDays(), true)
        ) {
            return false;
        }

        // Match exact local HH:MM.
        if ($localNow->format('H:i') !== $reminder->reminder_time) {
            return false;
        }

        // Prevent sending more than once on the same day.
        if ($reminder->last_sent_date === $todayString) {
            return false;
        }

        return true;
    }

    /**
     * Check all active reminders and dispatch desktop notifications for any that are due.
     */
    public function sendDueReminders(?CarbonInterface $now = null): int
    {
        $referenceNow = $now ? Carbon::instance($now) : Carbon::now();

        $reminders = HabitReminder::with(['habit.completions', 'habit.pauses'])
            ->where('enabled', true)
            ->get();

        $sent = 0;

        foreach ($reminders as $reminder) {
            if (! $this->isDueAt($reminder, $referenceNow)) {
                continue;
            }

            $localToday = $referenceNow
                ->copy()
                ->setTimezone($reminder->resolvedTimezone())
                ->toDateString();

            $this->dispatchNotification(
                $reminder->habit,
                "habit-reminder-{$reminder->habit_id}-{$localToday}",
            );

            $reminder->forceFill([
                'last_sent_date' => $localToday,
                'snoozed_until' => null,
            ])->save();

            $sent++;
        }

        return $sent;
    }

    /**
     * Snooze a reminder for N minutes from now.
     */
    public function snooze(HabitReminder $reminder, int $minutes, ?CarbonInterface $now = null): Carbon
    {
        $until = ($now ? Carbon::instance($now) : Carbon::now())->copy()->addMinutes($minutes);

        $reminder->forceFill([
            'snoozed_until' => $until,
            'dismissed_missed_date' => null,
        ])->save();

        return $until;
    }

    /**
     * Dismiss today's missed-reminder notice for a habit without turning off future reminders.
     */
    public function dismissMissedForToday(HabitReminder $reminder, ?CarbonInterface $now = null): void
    {
        $localToday = ($now ? Carbon::instance($now) : Carbon::now())
            ->copy()
            ->setTimezone($reminder->resolvedTimezone())
            ->toDateString();

        $reminder->forceFill([
            'dismissed_missed_date' => $localToday,
        ])->save();
    }

    /**
     * Find reminders scheduled earlier today that were missed while the app was closed.
     *
     * @return list<array<string, mixed>>
     */
    public function missedRemindersToday(?CarbonInterface $now = null): array
    {
        $referenceNow = $now ? Carbon::instance($now) : Carbon::now();

        $reminders = HabitReminder::with(['habit.completions', 'habit.pauses'])
            ->where('enabled', true)
            ->get();

        $missed = [];

        foreach ($reminders as $reminder) {
            $habit = $reminder->habit;
            if (! $habit) {
                continue;
            }

            $localNow = $referenceNow->copy()->setTimezone($reminder->resolvedTimezone());
            $todayString = $localNow->toDateString();

            if ($todayString < $habit->start_date->toDateString()) {
                continue;
            }

            if ($this->scheduleService->isPausedOn($habit, $localNow)) {
                continue;
            }

            if (
                $reminder->repeat_type === HabitReminder::REPEAT_WEEKDAYS
                && ! in_array($localNow->dayOfWeekIso, $reminder->normalizedRepeatDays(), true)
            ) {
                continue;
            }

            // Already sent, already dismissed, or snoozed into the future.
            if ($reminder->last_sent_date === $todayString || $reminder->dismissed_missed_date === $todayString) {
                continue;
            }

            if ($reminder->snoozed_until !== null && $reminder->snoozed_until->gt($referenceNow)) {
                continue;
            }

            // Only missed if the scheduled time has already strictly passed today.
            if ($localNow->format('H:i') <= $reminder->reminder_time) {
                continue;
            }

            if ($this->isHabitCompletedOnDate($habit, $todayString)) {
                continue;
            }

            $missed[] = [
                'habit_id' => $habit->id,
                'habit_name' => $habit->name,
                'prompt' => $this->buildPrompt($habit),
                'reminder_time' => $reminder->reminder_time,
                'formatted_time' => $reminder->formattedTime(),
                'scheduled_today' => $this->scheduleService->isScheduledOn($habit, $localNow),
            ];
        }

        return $missed;
    }

    /**
     * Immediately send a sample desktop notification for a habit.
     */
    public function sendTestNotification(Habit $habit): void
    {
        $this->dispatchNotification($habit, "habit-reminder-test-{$habit->id}");
    }

    private function dispatchNotification(Habit $habit, string $reference): void
    {
        Notification::title($habit->name)
            ->message($this->buildPrompt($habit))
            ->reference($reference)
            ->show();
    }

    private function isHabitCompletedOnDate(Habit $habit, string $dateString): bool
    {
        if ($habit->relationLoaded('completions')) {
            return $habit->completions->contains(
                fn ($completion) => (string) $completion->completed_date === $dateString,
            );
        }

        return $habit->completions()
            ->where('completed_date', $dateString)
            ->exists();
    }
}
