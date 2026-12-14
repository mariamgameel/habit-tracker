<?php

namespace App\Http\Controllers;

use App\Models\Habit;
use App\Services\HabitScheduleService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;

class HabitCompletionController extends Controller
{
    public function toggleToday(Habit $habit, HabitScheduleService $scheduleService): RedirectResponse
    {
        $today = Carbon::today();
        $todayString = $today->toDateString();

        $existing = $habit->completions()
            ->where('completed_date', $todayString)
            ->first();

        if ($existing) {
            $existing->delete();

            return redirect()
                ->back()
                ->with('success', 'Completion undone for today.');
        }

        if (! $scheduleService->isScheduledOn($habit, $today)) {
            return redirect()
                ->back()
                ->with('error', 'This habit is not scheduled for today.');
        }

        $habit->completions()->firstOrCreate([
            'completed_date' => $todayString,
        ]);

        return redirect()
            ->back()
            ->with('success', 'Habit marked complete for today!');
    }

    public function completeToday(Habit $habit, HabitScheduleService $scheduleService): RedirectResponse
    {
        $today = Carbon::today();
        $todayString = $today->toDateString();

        if (! $scheduleService->isScheduledOn($habit, $today)) {
            return redirect()
                ->back()
                ->with('error', 'This habit is not scheduled for today.');
        }

        $habit->completions()->firstOrCreate([
            'completed_date' => $todayString,
        ]);

        return redirect()
            ->back()
            ->with('success', 'Habit marked complete for today!');
    }

    public function undoToday(Habit $habit): RedirectResponse
    {
        $todayString = Carbon::today()->toDateString();

        $habit->completions()
            ->where('completed_date', $todayString)
            ->delete();

        return redirect()
            ->back()
            ->with('success', 'Completion undone for today.');
    }
}
