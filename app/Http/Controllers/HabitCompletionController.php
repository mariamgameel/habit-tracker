<?php

namespace App\Http\Controllers;

use App\Models\Habit;
use App\Services\HabitScheduleService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class HabitCompletionController extends Controller
{
    public function toggleToday(Request $request, Habit $habit, HabitScheduleService $scheduleService): RedirectResponse
    {
        $validated = $request->validate([
            'note' => ['nullable', 'string', 'max:280'],
        ]);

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
                ->with('error', $habit->isPaused()
                    ? 'Resume this habit before recording a completion.'
                    : 'This habit is not scheduled for today.');
        }

        $note = isset($validated['note']) && trim($validated['note']) !== ''
            ? trim($validated['note'])
            : null;

        $habit->completions()->firstOrCreate(
            ['completed_date' => $todayString],
            ['note' => $note],
        );

        return redirect()
            ->back()
            ->with('success', 'Habit marked complete for today!');
    }

    public function completeToday(Request $request, Habit $habit, HabitScheduleService $scheduleService): RedirectResponse
    {
        $validated = $request->validate([
            'note' => ['nullable', 'string', 'max:280'],
        ]);

        $today = Carbon::today();
        $todayString = $today->toDateString();

        if (! $scheduleService->isScheduledOn($habit, $today)) {
            return redirect()
                ->back()
                ->with('error', $habit->isPaused()
                    ? 'Resume this habit before recording a completion.'
                    : 'This habit is not scheduled for today.');
        }

        $note = isset($validated['note']) && trim($validated['note']) !== ''
            ? trim($validated['note'])
            : null;

        $completion = $habit->completions()->firstOrCreate(
            ['completed_date' => $todayString],
            ['note' => $note],
        );

        if ($note !== null && $completion->note !== $note) {
            $completion->update(['note' => $note]);
        }

        return redirect()
            ->back()
            ->with('success', 'Habit marked complete for today!');
    }

    public function updateNote(Request $request, Habit $habit): RedirectResponse
    {
        $validated = $request->validate([
            'completed_date' => ['nullable', 'date'],
            'note' => ['nullable', 'string', 'max:280'],
        ]);

        $dateString = isset($validated['completed_date'])
            ? Carbon::parse($validated['completed_date'])->toDateString()
            : Carbon::today()->toDateString();

        $completion = $habit->completions()
            ->where('completed_date', $dateString)
            ->first();

        if (! $completion) {
            return redirect()
                ->back()
                ->with('error', 'Mark the habit complete first to add a note.');
        }

        $note = isset($validated['note']) && trim($validated['note']) !== ''
            ? trim($validated['note'])
            : null;

        $completion->update(['note' => $note]);

        return redirect()
            ->back()
            ->with('success', $note !== null ? 'Completion note saved.' : 'Completion note cleared.');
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
