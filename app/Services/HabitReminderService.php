<?php

namespace App\Services;

use App\Models\Habit;
use App\Models\HabitReminder;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Native\Desktop\Facades\Notification;

class HabitReminderService
{
    /**
     * Format a friendly desktop notification prompt, e.g. "Time to read 10 pages."
     */
    public function buildPrompt(Habit $habit): string
    {
        $name = rtrim(trim($habit->name), '.!?');

        if ($name === '') {
            return 'Time to complete your habit.';
        }

        // Lowercase the first character unless the second character is also uppercase (e.g. "SQL practice").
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

        $localNow = ($now ? Carbon::instance($now) : Carbon::now())
            ->copy()
            ->setTimezone($reminder->resolvedTimezone());

        $todayString = $localNow->toDateString();

        // Don't remind before the habit's calendar start date.
        if ($todayString < $habit->start_date->toDateString()) {
            return false;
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

        // Skip if the habit is already completed today.
        if ($this->isHabitCompletedOnDate($habit, $todayString)) {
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

        $reminders = HabitReminder::with(['habit.completions'])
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

            $reminder->forceFill(['last_sent_date' => $localToday])->save();
            $sent++;
        }

        return $sent;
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
