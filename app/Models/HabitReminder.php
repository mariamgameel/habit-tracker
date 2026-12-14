<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HabitReminder extends Model
{
    use HasFactory;

    public const REPEAT_DAILY = 'daily';

    public const REPEAT_WEEKDAYS = 'weekdays';

    protected $fillable = [
        'habit_id',
        'reminder_time',
        'repeat_type',
        'repeat_days',
        'enabled',
        'timezone',
        'last_sent_date',
        'snoozed_until',
        'dismissed_missed_date',
    ];

    protected function casts(): array
    {
        return [
            'repeat_days' => 'array',
            'enabled' => 'boolean',
            'snoozed_until' => 'datetime',
        ];
    }

    /**
     * Always store last_sent_date as a canonical YYYY-MM-DD string in SQLite.
     */
    protected function lastSentDate(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? substr($value, 0, 10) : null,
            set: fn (CarbonInterface|string|null $value) => match (true) {
                $value === null => null,
                $value instanceof CarbonInterface => $value->toDateString(),
                default => Carbon::parse($value)->toDateString(),
            },
        );
    }

    protected function dismissedMissedDate(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? substr($value, 0, 10) : null,
            set: fn (CarbonInterface|string|null $value) => match (true) {
                $value === null => null,
                $value instanceof CarbonInterface => $value->toDateString(),
                default => Carbon::parse($value)->toDateString(),
            },
        );
    }

    public function habit(): BelongsTo
    {
        return $this->belongsTo(Habit::class);
    }

    /**
     * Normalized sorted list of ISO weekday numbers (1-7) for weekday repeats.
     *
     * @return list<int>
     */
    public function normalizedRepeatDays(): array
    {
        if ($this->repeat_type !== self::REPEAT_WEEKDAYS || empty($this->repeat_days)) {
            return [];
        }

        $days = array_values(array_unique(array_filter(
            array_map('intval', $this->repeat_days),
            fn (int $day) => $day >= 1 && $day <= 7,
        )));

        sort($days);

        return $days;
    }

    /**
     * Human-readable repeat description, e.g. "Every day" or "Mon, Wed, Fri".
     */
    public function repeatLabel(): string
    {
        if ($this->repeat_type === self::REPEAT_DAILY) {
            return 'Every day';
        }

        $days = $this->normalizedRepeatDays();

        if (count($days) === 7) {
            return 'Every day';
        }

        if ($days === [1, 2, 3, 4, 5]) {
            return 'Weekdays';
        }

        if ($days === [6, 7]) {
            return 'Weekends';
        }

        return implode(', ', array_map(
            fn (int $day) => Habit::WEEKDAY_LABELS[$day] ?? '',
            $days,
        ));
    }

    /**
     * Format 24-hour HH:MM into a friendly 12-hour label, e.g. "9:00 AM".
     */
    public function formattedTime(): string
    {
        return Carbon::createFromFormat('H:i', $this->reminder_time)->format('g:i A');
    }

    /**
     * Resolve the effective IANA timezone for this reminder.
     */
    public function resolvedTimezone(): string
    {
        if (is_string($this->timezone) && in_array($this->timezone, timezone_identifiers_list(), true)) {
            return $this->timezone;
        }

        return (string) config('app.timezone', 'UTC');
    }
}
