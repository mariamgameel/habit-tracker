<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Habit extends Model
{
    use HasFactory;

    public const SCHEDULE_DAILY = 'daily';

    public const SCHEDULE_WEEKDAYS = 'weekdays';

    public const SCHEDULE_WEEKLY_TARGET = 'weekly_target';

    /**
     * Suggested categories shown in the UI (users may also pick none).
     *
     * @var list<string>
     */
    public const CATEGORIES = [
        'Health',
        'Learning',
        'Work',
        'Mindfulness',
        'Personal',
        'Finance',
    ];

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
        'category',
        'schedule_type',
        'schedule_days',
        'weekly_target',
        'start_date',
        'paused_at',
    ];

    protected function casts(): array
    {
        return [
            'schedule_days' => 'array',
            'weekly_target' => 'integer',
            'start_date' => 'date',
        ];
    }

    protected function pausedAt(): Attribute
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

    public function completions(): HasMany
    {
        return $this->hasMany(HabitCompletion::class);
    }

    public function reminder(): HasOne
    {
        return $this->hasOne(HabitReminder::class);
    }

    public function pauses(): HasMany
    {
        return $this->hasMany(HabitPause::class);
    }

    public function isPaused(): bool
    {
        return $this->paused_at !== null;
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
     * Human-readable schedule description, e.g. "Every day", "Mon, Wed, Fri", or "3x per week".
     */
    public function scheduleLabel(): string
    {
        if ($this->schedule_type === self::SCHEDULE_DAILY) {
            return 'Every day';
        }

        if ($this->schedule_type === self::SCHEDULE_WEEKLY_TARGET) {
            $target = max(1, (int) ($this->weekly_target ?? 1));

            return $target === 1 ? '1x per week' : "{$target}x per week";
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
