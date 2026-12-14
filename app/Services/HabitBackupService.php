<?php

namespace App\Services;

use App\Models\AppSetting;
use App\Models\Habit;
use App\Models\HabitReminder;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class HabitBackupService
{
    public const SCHEMA_VERSION = 1;

    /**
     * Build a portable, versioned JSON backup array of all habits, completions, pauses, reminders, and preferences.
     *
     * @return array<string, mixed>
     */
    public function exportPayload(): array
    {
        $habits = Habit::with(['completions', 'reminder', 'pauses'])
            ->orderBy('id')
            ->get();

        return [
            'app' => 'Habit Tracker Desktop',
            'schema_version' => self::SCHEMA_VERSION,
            'exported_at' => Carbon::now()->toIso8601String(),
            'preferences' => AppSetting::preferences(),
            'habits' => $habits->map(function (Habit $habit): array {
                return [
                    'name' => $habit->name,
                    'description' => $habit->description,
                    'category' => $habit->category,
                    'schedule_type' => $habit->schedule_type,
                    'schedule_days' => $habit->schedule_type === Habit::SCHEDULE_WEEKDAYS
                        ? $habit->normalizedScheduleDays()
                        : null,
                    'weekly_target' => $habit->schedule_type === Habit::SCHEDULE_WEEKLY_TARGET
                        ? $habit->weekly_target
                        : null,
                    'start_date' => $habit->start_date->toDateString(),
                    'paused_at' => $habit->paused_at,
                    'pauses' => $habit->pauses
                        ->sortBy('paused_from')
                        ->values()
                        ->map(fn ($pause) => [
                            'paused_from' => $pause->paused_from,
                            'resumed_at' => $pause->resumed_at,
                        ])
                        ->all(),
                    'completions' => $habit->completions
                        ->sortBy('completed_date')
                        ->values()
                        ->map(fn ($completion) => [
                            'completed_date' => (string) $completion->completed_date,
                            'note' => $completion->note,
                        ])
                        ->all(),
                    'reminder' => $habit->reminder ? [
                        'reminder_time' => $habit->reminder->reminder_time,
                        'repeat_type' => $habit->reminder->repeat_type,
                        'repeat_days' => $habit->reminder->repeat_type === HabitReminder::REPEAT_WEEKDAYS
                            ? $habit->reminder->normalizedRepeatDays()
                            : null,
                        'enabled' => (bool) $habit->reminder->enabled,
                        'timezone' => $habit->reminder->timezone,
                    ] : null,
                ];
            })->all(),
        ];
    }

    /**
     * Generate a spreadsheet-friendly CSV export of habits and completion history.
     */
    public function exportCsv(): string
    {
        $habits = Habit::with(['completions', 'reminder'])
            ->orderBy('name')
            ->get();

        $stream = fopen('php://temp', 'r+');
        if ($stream === false) {
            return '';
        }

        fputcsv($stream, [
            'Habit Name',
            'Category',
            'Schedule',
            'Start Date',
            'Status',
            'Reminder',
            'Completed Date',
            'Note',
        ]);

        foreach ($habits as $habit) {
            $status = $habit->isPaused() ? 'Paused' : 'Active';
            $reminderLabel = $habit->reminder
                ? ($habit->reminder->enabled
                    ? $habit->reminder->reminder_time.' ('.$habit->reminder->repeatLabel().')'
                    : $habit->reminder->reminder_time.' (Off)')
                : 'None';

            $completions = $habit->completions->sortBy('completed_date');

            if ($completions->isEmpty()) {
                fputcsv($stream, [
                    $this->safeCsvCell($habit->name),
                    $this->safeCsvCell($habit->category ?? ''),
                    $habit->scheduleLabel(),
                    $habit->start_date->toDateString(),
                    $status,
                    $reminderLabel,
                    '',
                    '',
                ]);

                continue;
            }

            foreach ($completions as $completion) {
                fputcsv($stream, [
                    $this->safeCsvCell($habit->name),
                    $this->safeCsvCell($habit->category ?? ''),
                    $habit->scheduleLabel(),
                    $habit->start_date->toDateString(),
                    $status,
                    $reminderLabel,
                    (string) $completion->completed_date,
                    $this->safeCsvCell($completion->note ?? ''),
                ]);
            }
        }

        rewind($stream);
        $csv = stream_get_contents($stream) ?: '';
        fclose($stream);

        return $csv;
    }

    /**
     * Validate and import a JSON backup string in 'merge' or 'replace' mode.
     *
     * @return array{
     *     mode: string,
     *     habits_created: int,
     *     habits_merged: int,
     *     completions_added: int,
     *     completions_skipped: int,
     *     reminders_imported: int,
     *     reminders_skipped: int
     * }
     *
     * @throws ValidationException
     */
    public function importJson(string $rawJson, string $mode = 'merge'): array
    {
        if (! in_array($mode, ['merge', 'replace'], true)) {
            throw ValidationException::withMessages([
                'mode' => 'Import mode must be either "merge" or "replace".',
            ]);
        }

        try {
            $decoded = json_decode($rawJson, true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw ValidationException::withMessages([
                'backup_file' => 'The uploaded file is not valid JSON.',
            ]);
        }

        if (! is_array($decoded)) {
            throw ValidationException::withMessages([
                'backup_file' => 'Backup JSON must contain a top-level object.',
            ]);
        }

        $validated = $this->validateDecodedPayload($decoded);

        return DB::transaction(function () use ($validated, $mode): array {
            $summary = [
                'mode' => $mode,
                'habits_created' => 0,
                'habits_merged' => 0,
                'completions_added' => 0,
                'completions_skipped' => 0,
                'reminders_imported' => 0,
                'reminders_skipped' => 0,
            ];

            if ($mode === 'replace') {
                Habit::query()->delete();
            }

            if ($mode === 'replace' && isset($validated['preferences']) && is_array($validated['preferences'])) {
                $this->applyPreferences($validated['preferences']);
            }

            $existingByName = Habit::with(['completions', 'reminder', 'pauses'])
                ->get()
                ->keyBy(fn (Habit $habit) => mb_strtolower(trim($habit->name)));

            foreach ($validated['habits'] as $habitData) {
                $nameKey = mb_strtolower(trim($habitData['name']));
                /** @var Habit|null $habit */
                $habit = $mode === 'merge' ? $existingByName->get($nameKey) : null;

                if ($habit) {
                    $summary['habits_merged']++;
                } else {
                    $scheduleType = $habitData['schedule_type'];
                    $scheduleDays = $scheduleType === Habit::SCHEDULE_WEEKDAYS
                        ? $this->normalizeIntDays($habitData['schedule_days'] ?? [])
                        : null;
                    $weeklyTarget = $scheduleType === Habit::SCHEDULE_WEEKLY_TARGET
                        ? (int) ($habitData['weekly_target'] ?? 1)
                        : null;

                    $habit = Habit::create([
                        'name' => trim($habitData['name']),
                        'description' => isset($habitData['description']) && trim((string) $habitData['description']) !== ''
                            ? trim((string) $habitData['description'])
                            : null,
                        'category' => isset($habitData['category']) && trim((string) $habitData['category']) !== ''
                            ? trim((string) $habitData['category'])
                            : null,
                        'schedule_type' => $scheduleType,
                        'schedule_days' => $scheduleDays,
                        'weekly_target' => $weeklyTarget,
                        'start_date' => Carbon::parse($habitData['start_date'])->toDateString(),
                        'paused_at' => $habitData['paused_at'] ?? null,
                    ]);

                    $existingByName->put($nameKey, $habit);
                    $summary['habits_created']++;
                }

                // Merge pause intervals without duplicating identical start dates.
                $existingPauseStarts = $habit->pauses()->pluck('paused_from')->all();
                foreach ($habitData['pauses'] ?? [] as $pauseData) {
                    $pausedFrom = Carbon::parse($pauseData['paused_from'])->toDateString();
                    $resumedAt = isset($pauseData['resumed_at']) && $pauseData['resumed_at'] !== null
                        ? Carbon::parse($pauseData['resumed_at'])->toDateString()
                        : null;

                    if (! in_array($pausedFrom, $existingPauseStarts, true)) {
                        $habit->pauses()->create([
                            'paused_from' => $pausedFrom,
                            'resumed_at' => $resumedAt,
                        ]);
                        $existingPauseStarts[] = $pausedFrom;
                    }
                }

                // Merge completion history safely (deduplicated on habit_id + completed_date).
                $existingCompletions = $habit->completions()
                    ->get()
                    ->keyBy(fn ($completion) => (string) $completion->completed_date);

                foreach ($habitData['completions'] ?? [] as $completionData) {
                    $dateString = Carbon::parse($completionData['completed_date'])->toDateString();
                    $note = isset($completionData['note']) && trim((string) $completionData['note']) !== ''
                        ? trim((string) $completionData['note'])
                        : null;

                    $existingCompletion = $existingCompletions->get($dateString);
                    if ($existingCompletion) {
                        if ($existingCompletion->note === null && $note !== null) {
                            $existingCompletion->update(['note' => $note]);
                        }
                        $summary['completions_skipped']++;

                        continue;
                    }

                    $created = $habit->completions()->create([
                        'completed_date' => $dateString,
                        'note' => $note,
                    ]);

                    $existingCompletions->put($dateString, $created);
                    $summary['completions_added']++;
                }

                // Import reminder (in merge mode, never overwrite an existing reminder).
                if (! empty($habitData['reminder']) && is_array($habitData['reminder'])) {
                    if ($habit->reminder()->exists()) {
                        $summary['reminders_skipped']++;
                    } else {
                        $rem = $habitData['reminder'];
                        $repeatType = $rem['repeat_type'];
                        $habit->reminder()->create([
                            'reminder_time' => $rem['reminder_time'],
                            'repeat_type' => $repeatType,
                            'repeat_days' => $repeatType === HabitReminder::REPEAT_WEEKDAYS
                                ? $this->normalizeIntDays($rem['repeat_days'] ?? [])
                                : null,
                            'enabled' => (bool) ($rem['enabled'] ?? true),
                            'timezone' => $rem['timezone'] ?? config('app.timezone', 'UTC'),
                        ]);
                        $summary['reminders_imported']++;
                    }
                }
            }

            return $summary;
        });
    }

    /**
     * @param  array<string, mixed>  $decoded
     * @return array<string, mixed>
     *
     * @throws ValidationException
     */
    private function validateDecodedPayload(array $decoded): array
    {
        $validator = Validator::make($decoded, [
            'schema_version' => ['required', 'integer', 'in:1'],
            'habits' => ['required', 'array'],
            'habits.*.name' => ['required', 'string', 'max:120'],
            'habits.*.description' => ['nullable', 'string', 'max:500'],
            'habits.*.category' => ['nullable', 'string', 'max:40'],
            'habits.*.schedule_type' => ['required', Rule::in([
                Habit::SCHEDULE_DAILY,
                Habit::SCHEDULE_WEEKDAYS,
                Habit::SCHEDULE_WEEKLY_TARGET,
            ])],
            'habits.*.schedule_days' => ['nullable', 'array'],
            'habits.*.schedule_days.*' => ['integer', 'between:1,7'],
            'habits.*.weekly_target' => ['nullable', 'integer', 'between:1,7'],
            'habits.*.start_date' => ['required', 'date'],
            'habits.*.paused_at' => ['nullable', 'date'],
            'habits.*.pauses' => ['nullable', 'array'],
            'habits.*.pauses.*.paused_from' => ['required', 'date'],
            'habits.*.pauses.*.resumed_at' => ['nullable', 'date'],
            'habits.*.completions' => ['nullable', 'array'],
            'habits.*.completions.*.completed_date' => ['required', 'date'],
            'habits.*.completions.*.note' => ['nullable', 'string', 'max:280'],
            'habits.*.reminder' => ['nullable', 'array'],
            'habits.*.reminder.reminder_time' => ['required_with:habits.*.reminder', 'date_format:H:i'],
            'habits.*.reminder.repeat_type' => ['required_with:habits.*.reminder', Rule::in([
                HabitReminder::REPEAT_DAILY,
                HabitReminder::REPEAT_WEEKDAYS,
            ])],
            'habits.*.reminder.repeat_days' => ['nullable', 'array'],
            'habits.*.reminder.repeat_days.*' => ['integer', 'between:1,7'],
            'habits.*.reminder.enabled' => ['nullable', 'boolean'],
            'habits.*.reminder.timezone' => ['nullable', 'string', 'timezone:all'],
            'preferences' => ['nullable', 'array'],
            'preferences.theme' => ['nullable', Rule::in(['light', 'dark', 'system'])],
            'preferences.week_starts_on' => ['nullable', 'integer', Rule::in([1, 7])],
            'preferences.daily_goal_percent' => ['nullable', 'integer', 'between:10,100'],
        ], [
            'schema_version.required' => 'Backup file is missing a schema_version field.',
            'schema_version.in' => 'Unsupported backup schema version.',
            'habits.required' => 'Backup file must include a habits array.',
        ]);

        $validator->after(function ($v) use ($decoded): void {
            foreach ($decoded['habits'] ?? [] as $index => $habit) {
                if (! is_array($habit)) {
                    continue;
                }
                $type = $habit['schedule_type'] ?? null;
                if ($type === Habit::SCHEDULE_WEEKDAYS && empty($habit['schedule_days'])) {
                    $v->errors()->add("habits.{$index}.schedule_days", 'Weekday habits must specify at least one day.');
                }
                if ($type === Habit::SCHEDULE_WEEKLY_TARGET && empty($habit['weekly_target'])) {
                    $v->errors()->add("habits.{$index}.weekly_target", 'Weekly-target habits must specify a target between 1 and 7.');
                }
                $rem = $habit['reminder'] ?? null;
                if (is_array($rem) && ($rem['repeat_type'] ?? null) === HabitReminder::REPEAT_WEEKDAYS && empty($rem['repeat_days'])) {
                    $v->errors()->add("habits.{$index}.reminder.repeat_days", 'Weekday reminders must specify at least one day.');
                }
            }
        });

        return $validator->validate();
    }

    /**
     * @param  array<string, mixed>  $preferences
     */
    private function applyPreferences(array $preferences): void
    {
        if (isset($preferences['theme'])) {
            AppSetting::setPreference(AppSetting::KEY_THEME, (string) $preferences['theme']);
        }
        if (isset($preferences['week_starts_on'])) {
            AppSetting::setPreference(AppSetting::KEY_WEEK_STARTS_ON, (int) $preferences['week_starts_on']);
        }
        if (isset($preferences['daily_goal_percent'])) {
            AppSetting::setPreference(AppSetting::KEY_DAILY_GOAL_PERCENT, (int) $preferences['daily_goal_percent']);
        }
    }

    /**
     * @param  array<int, int|string>  $days
     * @return list<int>
     */
    private function normalizeIntDays(array $days): array
    {
        $normalized = array_values(array_unique(array_map('intval', $days)));
        sort($normalized);

        return $normalized;
    }

    /**
     * Prevent spreadsheet formula injection when exporting user text to CSV.
     */
    private function safeCsvCell(string $value): string
    {
        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@'], true)) {
            return "'".$value;
        }

        return $value;
    }
}
