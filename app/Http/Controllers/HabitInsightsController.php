<?php

namespace App\Http\Controllers;

use App\Models\Habit;
use App\Services\HabitInsightsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HabitInsightsController extends Controller
{
    public function index(Request $request, HabitInsightsService $insightsService): Response
    {
        $habits = Habit::with(['completions', 'pauses'])
            ->orderBy('name')
            ->get();

        $category = $request->string('category')->trim()->toString();
        $category = $category !== '' ? $category : null;

        $habitId = $request->filled('habit_id') ? $request->integer('habit_id') : null;
        if ($habitId !== null && ! $habits->contains('id', $habitId)) {
            $habitId = null;
        }

        return Inertia::render('Insights/Index', [
            'insights' => $insightsService->buildInsights($habits, $category, $habitId),
        ]);
    }
}
