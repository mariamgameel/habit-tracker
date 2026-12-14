<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Habit extends Model
{
    use HasFactory;

    public const SCHEDULE_DAILY = 'daily';

    public const SCHEDULE_WEEKDAYS = 'weekdays';

    /**
     * ISO-8601 weekday labels (1 = Monday ... 7 = Sunday).
     *
     * @var array<int, string>
     */
    public const WEEKDAY_LABELS = [
        1 => 'Mon',
        2 => 'Tue',
        3 => 'Wed',
        4 => 'Thu',
        5 => 'Fri',
        6 => 'Sat',
        7 => 'Sun',
    ];

    protected $fillable = [
        'name',
        'description',
        'schedule_type',
        'schedule_days',
        'start_date',
    ];

    protected function casts(): array
    {
        return [
            'schedule_days' => 'array',
            'start_date' => 'date',
        ];
    }

    public function completions(): HasMany
    {
        return $this->hasMany(HabitCompletion::class);
    }

    public function reminder(): HasOne
    {
        return $this->hasOne(HabitReminder::class);
    }

    /**
     * Normalized sorted list of ISO weekday numbers (1-7) for weekday schedules.
     *
     * @return list<int>
     */
    public function normalizedScheduleDays(): array
    {
        if ($this->schedule_type !== self::SCHEDULE_WEEKDAYS || empty($this->schedule_days)) {
            return [];
        }

        $days = array_values(array_unique(array_filter(
            array_map('intval', $this->schedule_days),
            fn (int $day) => $day >= 1 && $day <= 7,
        )));

        sort($days);

        return $days;
    }

    /**
     * Human-readable schedule description, e.g. "Every day" or "Mon, Wed, Fri".
     */
    public function scheduleLabel(): string
    {
        if ($this->schedule_type === self::SCHEDULE_DAILY) {
            return 'Every day';
        }

        $days = $this->normalizedScheduleDays();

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
            fn (int $day) => self::WEEKDAY_LABELS[$day] ?? '',
            $days,
        ));
    }
}
