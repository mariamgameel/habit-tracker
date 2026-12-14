import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { BarChart3, CalendarDays, CheckCircle2, Filter, Flame, PauseCircle, TrendingUp } from 'lucide-react';
import AppLayout from '../../Components/AppLayout';

const HEATMAP_LEVEL_CLASSES = [
    'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80',
    'bg-emerald-200 dark:bg-emerald-900/70 border-emerald-300 dark:border-emerald-800',
    'bg-emerald-400 dark:bg-emerald-700 border-emerald-500 dark:border-emerald-600',
    'bg-emerald-500 dark:bg-emerald-600 border-emerald-600 dark:border-emerald-500',
    'bg-emerald-600 dark:bg-emerald-500 border-emerald-700 dark:border-emerald-400',
];

export default function Index({ insights }) {
    const {
        filters,
        availableCategories,
        availableHabits,
        dailyGoalPercent,
        overview,
        heatmap,
        weeklyTrend,
        monthlyTrend,
        comparison,
    } = insights;

    const [chartRange, setChartRange] = useState('weekly');
    const [activeDay, setActiveDay] = useState(null);

    const applyFilters = (nextCategory, nextHabitId) => {
        const params = {};
        if (nextCategory) params.category = nextCategory;
        if (nextHabitId) params.habit_id = nextHabitId;

        router.get('/insights', params, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const chartBars = chartRange === 'weekly' ? weeklyTrend : monthlyTrend;
    const hasActiveFilter = Boolean(filters.category || filters.habit_id);

    return (
        <AppLayout>
            <Head title="Progress Insights" />

            <div className="space-y-6">
                {/* Page Header & Filters */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                                <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                                Progress Insights
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Review weekly and monthly completion trends, 12-week consistency, and habit comparisons.
                            </p>
                        </div>

                        {hasActiveFilter && (
                            <button
                                type="button"
                                onClick={() => applyFilters('', '')}
                                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 cursor-pointer"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>

                    {availableHabits.length > 0 && (
                        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                                Filter:
                            </span>

                            {availableCategories.length > 0 && (
                                <div className="flex items-center gap-1.5">
                                    <label htmlFor="insights-category" className="sr-only">
                                        Filter by category
                                    </label>
                                    <select
                                        id="insights-category"
                                        value={filters.category ?? ''}
                                        onChange={(e) => applyFilters(e.target.value, '')}
                                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                                    >
                                        <option value="">All categories</option>
                                        {availableCategories.map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="flex items-center gap-1.5">
                                <label htmlFor="insights-habit" className="sr-only">
                                    Filter by habit
                                </label>
                                <select
                                    id="insights-habit"
                                    value={filters.habit_id ?? ''}
                                    onChange={(e) => applyFilters(filters.category ?? '', e.target.value)}
                                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                                >
                                    <option value="">All habits ({availableHabits.length})</option>
                                    {availableHabits.map((h) => (
                                        <option key={h.id} value={h.id}>
                                            {h.name}
                                            {h.category ? ` (${h.category})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}
                </section>

                {availableHabits.length === 0 ? (
                    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-10 text-center">
                        <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
                            No habit data to analyze yet
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Create a habit and record completions to see your heatmap and weekly/monthly trends.
                        </p>
                        <Link
                            href="/"
                            className="inline-flex items-center mt-4 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
                        >
                            Go to Today&apos;s Habits
                        </Link>
                    </section>
                ) : (
                    <>
                        {/* Overview Stat Cards */}
                        <section aria-label="Overview metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Last 7 Days</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                    {overview.rate_7d}%
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {overview.completions_7d} completions
                                </p>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Last 30 Days</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                    {overview.rate_30d}%
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {overview.completions_30d} completions
                                </p>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                                    All-Time Completions
                                </p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                    {overview.total_completions}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {overview.active_habits} active
                                    {overview.paused_habits > 0 ? ` · ${overview.paused_habits} paused` : ''}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <Flame className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
                                    Top Active Streak
                                </p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                    {overview.best_current_streak}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                    {overview.best_streak_habit ?? 'Start completing habits'}
                                </p>
                            </div>
                        </section>

                        {/* 12-Week Calendar Heatmap */}
                        <section
                            aria-labelledby="heatmap-heading"
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2
                                        id="heatmap-heading"
                                        className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
                                    >
                                        <CalendarDays className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                        12-Week Activity Heatmap
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Hover or focus any day cell to inspect daily completion details.
                                    </p>
                                </div>

                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    <span>Less</span>
                                    {[0, 1, 2, 3, 4].map((lvl) => (
                                        <span
                                            key={lvl}
                                            aria-hidden="true"
                                            className={`w-3.5 h-3.5 rounded-sm border ${HEATMAP_LEVEL_CLASSES[lvl]}`}
                                        />
                                    ))}
                                    <span>More</span>
                                </div>
                            </div>

                            <div className="overflow-x-auto pb-1">
                                <div className="inline-flex gap-2 min-w-max">
                                    {/* Weekday Labels Column */}
                                    <div className="flex flex-col gap-1.5 pt-5 pr-1 text-[11px] text-slate-400 dark:text-slate-500">
                                        {heatmap.weekday_headers.map((dayLabel) => (
                                            <span key={dayLabel} className="h-5 leading-5">
                                                {dayLabel}
                                            </span>
                                        ))}
                                    </div>

                                    {/* 12 Week Columns */}
                                    <div className="flex gap-1.5">
                                        {heatmap.weeks.map((week) => (
                                            <div key={week.week_start} className="flex flex-col gap-1.5">
                                                <span className="h-4 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                                                    {week.month_label}
                                                </span>
                                                {week.days.map((day) => {
                                                    const label = day.is_future
                                                        ? `${day.formatted_date}: upcoming`
                                                        : `${day.formatted_date}: ${day.completed} of ${day.scheduled} completed (${day.rate}%)`;
                                                    return (
                                                        <button
                                                            key={day.date}
                                                            type="button"
                                                            disabled={day.is_future}
                                                            onMouseEnter={() => setActiveDay(day)}
                                                            onFocus={() => setActiveDay(day)}
                                                            aria-label={label}
                                                            title={label}
                                                            className={`w-5 h-5 rounded-md border transition-transform ${
                                                                day.is_future
                                                                    ? 'bg-transparent border-dashed border-slate-200 dark:border-slate-800 cursor-default'
                                                                    : `${HEATMAP_LEVEL_CLASSES[day.level]} hover:scale-110 cursor-pointer`
                                                            } ${
                                                                day.is_today
                                                                    ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900'
                                                                    : ''
                                                            }`}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div
                                aria-live="polite"
                                className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3.5 py-2 border border-slate-200/70 dark:border-slate-700"
                            >
                                {activeDay ? (
                                    <span>
                                        <strong>{activeDay.formatted_date}:</strong> {activeDay.completed} completed
                                        {activeDay.scheduled > 0
                                            ? ` out of ${activeDay.scheduled} scheduled (${activeDay.rate}%)`
                                            : ''}
                                    </span>
                                ) : (
                                    <span>Select or hover a day above to see its completion breakdown.</span>
                                )}
                            </div>
                        </section>

                        {/* Weekly & Monthly Completion Chart */}
                        <section
                            aria-labelledby="trend-chart-heading"
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2
                                        id="trend-chart-heading"
                                        className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
                                    >
                                        <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                                        Completion Trend
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {chartRange === 'weekly'
                                            ? 'Completion rate over the last 8 weeks'
                                            : 'Completion rate over the last 6 months'}{' '}
                                        &middot; Daily goal: {dailyGoalPercent}%
                                    </p>
                                </div>

                                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                                    <button
                                        type="button"
                                        onClick={() => setChartRange('weekly')}
                                        aria-pressed={chartRange === 'weekly'}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                            chartRange === 'weekly'
                                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        Weekly
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setChartRange('monthly')}
                                        aria-pressed={chartRange === 'monthly'}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                            chartRange === 'monthly'
                                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        Monthly
                                    </button>
                                </div>
                            </div>

                            <div className="relative pt-4">
                                <div
                                    className="grid gap-3 items-end h-48"
                                    style={{ gridTemplateColumns: `repeat(${chartBars.length}, minmax(0, 1fr))` }}
                                >
                                    {chartBars.map((bar) => {
                                        const meetsGoal = bar.rate >= dailyGoalPercent && bar.scheduled > 0;
                                        return (
                                            <div
                                                key={bar.label}
                                                className="flex flex-col items-center justify-end h-full gap-1.5"
                                            >
                                                <span className="text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                                                    {bar.rate}%
                                                </span>
                                                <div className="w-full max-w-12 h-32 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-end overflow-hidden p-1">
                                                    <div
                                                        role="img"
                                                        aria-label={`${bar.range_label ?? bar.full_label}: ${bar.completed} of ${bar.scheduled} (${bar.rate}%)`}
                                                        title={`${bar.range_label ?? bar.full_label}: ${bar.completed}/${bar.scheduled} (${bar.rate}%)`}
                                                        className={`w-full rounded-lg transition-all duration-300 ${
                                                            meetsGoal
                                                                ? 'bg-emerald-500'
                                                                : bar.is_current
                                                                  ? 'bg-indigo-600 dark:bg-indigo-500'
                                                                  : 'bg-indigo-400/80 dark:bg-indigo-600/80'
                                                        }`}
                                                        style={{ height: `${Math.max(bar.rate, bar.completed > 0 ? 8 : 0)}%` }}
                                                    />
                                                </div>
                                                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center truncate w-full">
                                                    {bar.label}
                                                </span>
                                                <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                                                    {bar.completed}/{bar.scheduled}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>

                        {/* Habit Comparison Table */}
                        <section
                            aria-labelledby="comparison-heading"
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden"
                        >
                            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                                <h2 id="comparison-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                                    Habit Comparison
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Compare consistency and streaks side by side across your habits.
                                </p>
                            </div>

                            {comparison.length === 0 ? (
                                <p className="p-6 text-sm text-slate-500 dark:text-slate-400 text-center">
                                    No habits match the selected filter.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            <tr>
                                                <th className="px-5 py-3 font-semibold">Habit</th>
                                                <th className="px-4 py-3 font-semibold">Schedule</th>
                                                <th className="px-4 py-3 font-semibold">7d</th>
                                                <th className="px-4 py-3 font-semibold">30d Rate</th>
                                                <th className="px-4 py-3 font-semibold">Current Streak</th>
                                                <th className="px-4 py-3 font-semibold">Best</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                            {comparison.map((row) => (
                                                <tr
                                                    key={row.id}
                                                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                                                >
                                                    <td className="px-5 py-3.5">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <Link
                                                                href={`/habits/${row.id}`}
                                                                className="font-semibold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                                                            >
                                                                {row.name}
                                                            </Link>
                                                            {row.category && (
                                                                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                                                                    {row.category}
                                                                </span>
                                                            )}
                                                            {row.is_paused && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500">
                                                                    <PauseCircle className="w-3 h-3" aria-hidden="true" />
                                                                    Paused
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                        {row.schedule_label}
                                                    </td>
                                                    <td className="px-4 py-3.5 tabular-nums text-slate-700 dark:text-slate-200">
                                                        {row.completions_7d}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <div className="flex items-center gap-2 min-w-[110px]">
                                                            <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full ${
                                                                        row.rate_30d >= dailyGoalPercent
                                                                            ? 'bg-emerald-500'
                                                                            : 'bg-indigo-500'
                                                                    }`}
                                                                    style={{ width: `${row.rate_30d}%` }}
                                                                />
                                                            </div>
                                                            <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300 w-9 text-right">
                                                                {row.rate_30d}%
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3.5 tabular-nums whitespace-nowrap font-medium text-orange-600 dark:text-orange-400">
                                                        {row.current_streak} {row.streak_unit}
                                                    </td>
                                                    <td className="px-4 py-3.5 tabular-nums whitespace-nowrap text-slate-500 dark:text-slate-400">
                                                        {row.longest_streak} {row.streak_unit}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
