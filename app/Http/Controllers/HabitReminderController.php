<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpsertHabitReminderRequest;
use App\Models\Habit;
use App\Models\HabitReminder;
use App\Services\HabitReminderService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class HabitReminderController extends Controller
{
    public function upsert(UpsertHabitReminderRequest $request, Habit $habit): RedirectResponse
    {
        $validated = $request->validated();

        $repeatType = $validated['repeat_type'];
        $repeatDays = $this->normalizeRepeatDays($repeatType, $validated['repeat_days'] ?? null);

        $existing = $habit->reminder;
        $isNew = $existing === null;

        $attributes = [
            'reminder_time' => $validated['reminder_time'],
            'repeat_type' => $repeatType,
            'repeat_days' => $repeatDays,
            'enabled' => (bool) ($validated['enabled'] ?? true),
            'timezone' => $validated['timezone'] ?? $existing?->timezone ?? config('app.timezone', 'UTC'),
            'snoozed_until' => null,
            'dismissed_missed_date' => null,
        ];

        // If the user rescheduled the time, clear last_sent_date so the new time can still fire today.
        if ($existing && $existing->reminder_time !== $validated['reminder_time']) {
            $attributes['last_sent_date'] = null;
        }

        $habit->reminder()->updateOrCreate(
            ['habit_id' => $habit->id],
            $attributes,
        );

        return redirect()
            ->back()
            ->with('success', $isNew ? 'Desktop reminder set.' : 'Desktop reminder updated.');
    }

    public function toggle(Habit $habit): RedirectResponse
    {
        $reminder = $habit->reminder;

        if (! $reminder) {
            return redirect()
                ->back()
                ->with('error', 'No reminder is configured for this habit yet.');
        }

        $reminder->update([
            'enabled' => ! $reminder->enabled,
            'snoozed_until' => null,
        ]);

        return redirect()
            ->back()
            ->with('success', $reminder->enabled ? 'Reminder turned on.' : 'Reminder turned off.');
    }

    public function snooze(Request $request, Habit $habit, HabitReminderService $reminderService): RedirectResponse
    {
        $validated = $request->validate([
            'minutes' => ['required', 'integer', 'in:15,30,60'],
        ]);

        $reminder = $habit->reminder;

        if (! $reminder) {
            return redirect()
                ->back()
                ->with('error', 'No reminder is configured for this habit.');
        }

        $minutes = (int) $validated['minutes'];
        $until = $reminderService->snooze($reminder, $minutes)
            ->setTimezone($reminder->resolvedTimezone())
            ->format('g:i A');

        return redirect()
            ->back()
            ->with('success', "Reminder snoozed until {$until}.");
    }

    public function dismissMissed(Habit $habit, HabitReminderService $reminderService): RedirectResponse
    {
        $reminder = $habit->reminder;

        if ($reminder) {
            $reminderService->dismissMissedForToday($reminder);
        }

        return redirect()
            ->back()
            ->with('success', 'Missed reminder dismissed for today.');
    }

    public function destroy(Habit $habit): RedirectResponse
    {
        $habit->reminder()->delete();

        return redirect()
            ->back()
            ->with('success', 'Reminder removed.');
    }

    public function test(Habit $habit, HabitReminderService $reminderService): RedirectResponse
    {
        try {
            $reminderService->sendTestNotification($habit);
        } catch (ConnectionException) {
            return redirect()
                ->back()
                ->with('error', 'Desktop notifications require running inside the NativePHP desktop app.');
        }

        return redirect()
            ->back()
            ->with('success', 'Test desktop notification sent!');
    }

    /**
     * @param  array<int, int|string>|null  $days
     * @return list<int>|null
     */
    private function normalizeRepeatDays(string $repeatType, ?array $days): ?array
    {
        if ($repeatType !== HabitReminder::REPEAT_WEEKDAYS || empty($days)) {
            return null;
        }

        $normalized = array_values(array_unique(array_map('intval', $days)));
        sort($normalized);

        return $normalized;
    }
}
