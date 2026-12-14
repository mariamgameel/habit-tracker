<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class AppSetting extends Model
{
    public const KEY_THEME = 'theme';

    public const KEY_WEEK_STARTS_ON = 'week_starts_on';

    public const KEY_DAILY_GOAL_PERCENT = 'daily_goal_percent';

    public const KEY_OPEN_AT_LOGIN = 'open_at_login';

    public const DEFAULTS = [
        self::KEY_THEME => 'system',
        self::KEY_WEEK_STARTS_ON => 1, // 1 = Monday, 7 = Sunday
        self::KEY_DAILY_GOAL_PERCENT => 80,
        self::KEY_OPEN_AT_LOGIN => false,
    ];

    protected $fillable = [
        'key',
        'value',
    ];

    /**
     * Load all user preferences with safe defaults.
     *
     * @return array{theme: string, week_starts_on: int, daily_goal_percent: int, open_at_login: bool}
     */
    public static function preferences(): array
    {
        if (! Schema::hasTable('app_settings')) {
            return self::DEFAULTS;
        }

        $stored = self::query()->pluck('value', 'key')->all();

        $theme = (string) ($stored[self::KEY_THEME] ?? self::DEFAULTS[self::KEY_THEME]);
        if (! in_array($theme, ['light', 'dark', 'system'], true)) {
            $theme = self::DEFAULTS[self::KEY_THEME];
        }

        $weekStartsOn = (int) ($stored[self::KEY_WEEK_STARTS_ON] ?? self::DEFAULTS[self::KEY_WEEK_STARTS_ON]);
        if (! in_array($weekStartsOn, [1, 7], true)) {
            $weekStartsOn = self::DEFAULTS[self::KEY_WEEK_STARTS_ON];
        }

        $dailyGoal = (int) ($stored[self::KEY_DAILY_GOAL_PERCENT] ?? self::DEFAULTS[self::KEY_DAILY_GOAL_PERCENT]);
        $dailyGoal = max(10, min(100, $dailyGoal));

        $openAtLogin = filter_var(
            $stored[self::KEY_OPEN_AT_LOGIN] ?? self::DEFAULTS[self::KEY_OPEN_AT_LOGIN],
            FILTER_VALIDATE_BOOLEAN,
        );

        return [
            self::KEY_THEME => $theme,
            self::KEY_WEEK_STARTS_ON => $weekStartsOn,
            self::KEY_DAILY_GOAL_PERCENT => $dailyGoal,
            self::KEY_OPEN_AT_LOGIN => $openAtLogin,
        ];
    }

    public static function setPreference(string $key, string|int|bool $value): void
    {
        $serialized = is_bool($value) ? ($value ? '1' : '0') : (string) $value;

        self::query()->updateOrCreate(
            ['key' => $key],
            ['value' => $serialized],
        );
    }
}
