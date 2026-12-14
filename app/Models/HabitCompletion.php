<?php

namespace App\Models;

use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HabitCompletion extends Model
{
    use HasFactory;

    protected $fillable = [
        'habit_id',
        'completed_date',
        'note',
    ];

    /**
     * Always store completed_date as a canonical YYYY-MM-DD string in SQLite
     * so unique(habit_id, completed_date) and exact lookups match reliably.
     */
    protected function completedDate(): Attribute
    {
        return Attribute::make(
            get: fn (?string $value) => $value ? substr($value, 0, 10) : null,
            set: fn (CarbonInterface|string $value) => $value instanceof CarbonInterface
                ? $value->toDateString()
                : Carbon::parse($value)->toDateString(),
        );
    }

    public function habit(): BelongsTo
    {
        return $this->belongsTo(Habit::class);
    }
}
