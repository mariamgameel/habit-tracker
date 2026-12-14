<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreHabitRequest;
use App\Http\Requests\UpdateHabitRequest;
use App\Models\Habit;
use App\Services\HabitScheduleService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HabitController extends Controller
{
    public function index(HabitScheduleService $scheduleService): Response
    {
        $today = Carbon::today();
        $habits = Habit::with(['completions', 'reminder'])
            ->orderBy('created_at')
            ->get();

        $dailySummary = $scheduleService->dailySummary($habits, $today);

        $formattedHabits = $habits
            ->map(fn (Habit $habit) => $scheduleService->toCardData($habit, $today))
            ->values();

        return Inertia::render('Habits/Index', [
            'habits' => $formattedHabits,
            'dailySummary' => $dailySummary,
            'today' => $today->toDateString(),
        ]);
    }

    public function store(StoreHabitRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $scheduleType = $validated['schedule_type'];
        $scheduleDays = $this->normalizeScheduleDays($scheduleType, $validated['schedule_days'] ?? null);

        Habit::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'schedule_type' => $scheduleType,
            'schedule_days' => $scheduleDays,
            'start_date' => $validated['start_date'] ?? Carbon::today()->toDateString(),
        ]);

        return redirect()
            ->route('habits.index')
            ->with('success', 'Habit created.');
    }

    public function show(Request $request, Habit $habit, HabitScheduleService $scheduleService): Response
    {
        $today = Carbon::today();
        $habit->load(['completions', 'reminder']);

        $year = (int) $request->integer('year', $today->year);
        $month = (int) $request->integer('month', $today->month);

        if ($year < 1970 || $year > 2100) {
            $year = $today->year;
        }

        if ($month < 1 || $month > 12) {
            $month = $today->month;
        }

        return Inertia::render('Habits/Show', [
            'habit' => $scheduleService->toCardData($habit, $today),
            'history' => $scheduleService->monthlyHistory($habit, $year, $month, $today),
            'today' => $today->toDateString(),
        ]);
    }

    public function update(UpdateHabitRequest $request, Habit $habit): RedirectResponse
    {
        $validated = $request->validated();

        $scheduleType = $validated['schedule_type'];
        $scheduleDays = $this->normalizeScheduleDays($scheduleType, $validated['schedule_days'] ?? null);

        $attributes = [
            'name' => $validated['name'],
            'description' => $validated['description'] ?? null,
            'schedule_type' => $scheduleType,
            'schedule_days' => $scheduleDays,
        ];

        if (array_key_exists('start_date', $validated)) {
            $attributes['start_date'] = $validated['start_date'];
        }

        $habit->update($attributes);

        return redirect()
            ->back()
            ->with('success', 'Habit updated.');
    }

    public function destroy(Habit $habit): RedirectResponse
    {
        $habit->delete();

        return redirect()
            ->route('habits.index')
            ->with('success', 'Habit deleted.');
    }

    /**
     * @param  array<int, int|string>|null  $days
     * @return list<int>|null
     */
    private function normalizeScheduleDays(string $scheduleType, ?array $days): ?array
    {
        if ($scheduleType !== Habit::SCHEDULE_WEEKDAYS || empty($days)) {
            return null;
        }

        $normalized = array_values(array_unique(array_map('intval', $days)));
        sort($normalized);

        return $normalized;
    }
}
