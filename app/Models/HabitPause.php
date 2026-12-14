<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HabitPause extends Model
{
    use HasFactory;

    protected $fillable = [
        'habit_id',
        'paused_from',
        'resumed_at',
    ];

    protected function pausedFrom(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? substr($value, 0, 10) : null,
            set: fn (CarbonInterface|string $value) => $value instanceof CarbonInterface
                ? $value->toDateString()
                : Carbon::parse($value)->toDateString(),
        );
    }

    protected function resumedAt(): Attribute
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
}
