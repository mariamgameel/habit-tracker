<?php

namespace App\Http\Controllers;

use App\Models\AppSetting;
use App\Models\Habit;
use App\Models\HabitCompletion;
use App\Models\HabitReminder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Native\Desktop\Facades\App as NativeApp;

class SettingsController extends Controller
{
    public function index(): Response
    {
        $isBundled = false;
        try {
            $isBundled = NativeApp::isRunningBundled();
        } catch (ConnectionException) {
            $isBundled = false;
        }

        return Inertia::render('Settings/Index', [
            'preferences' => AppSetting::preferences(),
            'stats' => [
                'habits' => Habit::count(),
                'completions' => HabitCompletion::count(),
                'reminders' => HabitReminder::count(),
            ],
            'isBundled' => $isBundled,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'theme' => ['required', Rule::in(['light', 'dark', 'system'])],
            'week_starts_on' => ['required', 'integer', Rule::in([1, 7])],
            'daily_goal_percent' => ['required', 'integer', 'between:10,100'],
            'open_at_login' => ['boolean'],
        ]);

        AppSetting::setPreference(AppSetting::KEY_THEME, $validated['theme']);
        AppSetting::setPreference(AppSetting::KEY_WEEK_STARTS_ON, (int) $validated['week_starts_on']);
        AppSetting::setPreference(AppSetting::KEY_DAILY_GOAL_PERCENT, (int) $validated['daily_goal_percent']);

        $openAtLogin = (bool) ($validated['open_at_login'] ?? false);
        AppSetting::setPreference(AppSetting::KEY_OPEN_AT_LOGIN, $openAtLogin);

        try {
            if (NativeApp::isRunningBundled()) {
                NativeApp::openAtLogin($openAtLogin);
            }
        } catch (ConnectionException) {
            // Ignored outside the NativePHP desktop runtime (e.g. automated tests or browser).
        }

        return redirect()
            ->back()
            ->with('success', 'Preferences saved.');
    }
}
