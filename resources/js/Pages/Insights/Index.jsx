import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    BarChart3,
    CalendarDays,
    CheckCircle2,
    Filter,
    Flame,
    RotateCcw,
    Tag,
    Target,
    TrendingUp,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import StatusBadge from '../../Components/StatusBadge';

const HEATMAP_LEVELS = [
    {
        level: 0,
        label: '0%',
        classes: 'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80',
    },
    {
        level: 1,
        label: '1–33%',
        classes: 'bg-emerald-200 dark:bg-emerald-900/75 border-emerald-300 dark:border-emerald-800',
    },
    {
        level: 2,
        label: '34–66%',
        classes: 'bg-emerald-400 dark:bg-emerald-700 border-emerald-500 dark:border-emerald-600',
    },
    {
        level: 3,
        label: '67–99%',
        classes: 'bg-emerald-500 dark:bg-emerald-600 border-emerald-600 dark:border-emerald-500',
    },
    {
        level: 4,
        label: '100%',
        classes: 'bg-emerald-600 dark:bg-emerald-500 border-emerald-700 dark:border-emerald-400',
    },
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
    const [activeBar, setActiveBar] = useState(null);

    const applyFilters = (nextCategory, nextHabitId) => {
        const params = {};
        if (nextCategory) params.category = nextCategory;
        if (nextHabitId) params.habit_id = nextHabitId;

        setActiveDay(null);
        setActiveBar(null);

        router.get('/insights', params, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const chartBars = chartRange === 'weekly' ? weeklyTrend : monthlyTrend;
    const hasActiveFilter = Boolean(filters.category || filters.habit_id);
    const hasAnyCompletions = overview.total_completions > 0;
    const visibleHabitOptions = filters.category
        ? availableHabits.filter((h) => h.category === filters.category)
        : availableHabits;

    return (
        <AppLayout>
            <Head title="Progress Insights" />

            <div className="space-y-6">
                {/* Header & Filter Controls */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                                <BarChart3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                                <span>Progress Insights</span>
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Track 12-week consistency, weekly and monthly trends, and compare your habits side by
                                side.
                            </p>
                        </div>

                        {hasActiveFilter && (
                            <button
                                type="button"
                                onClick={() => applyFilters('', '')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Reset filters</span>
                            </button>
                        )}
                    </div>

                    {availableHabits.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                            <div>
                                <label
                                    htmlFor="insights-category"
                                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                                >
                                    <Tag className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                    <span>Category</span>
                                </label>
                                <select
                                    id="insights-category"
                                    value={filters.category ?? ''}
                                    disabled={availableCategories.length === 0}
                                    onChange={(e) => applyFilters(e.target.value, '')}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 disabled:opacity-60"
                                >
                                    <option value="">
                                        {availableCategories.length === 0
                                            ? 'No categories assigned yet'
                                            : `All categories (${availableCategories.length})`}
                                    </option>
                                    {availableCategories.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="insights-habit"
                                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5"
                                >
                                    <Filter className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                    <span>Habit</span>
                                </label>
                                <select
                                    id="insights-habit"
                                    value={filters.habit_id ?? ''}
                                    onChange={(e) => applyFilters(filters.category ?? '', e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100"
                                >
                                    <option value="">
                                        {filters.category
                                            ? `All ${filters.category} habits (${visibleHabitOptions.length})`
                                            : `All habits (${visibleHabitOptions.length})`}
                                    </option>
                                    {visibleHabitOptions.map((h) => (
                                        <option key={h.id} value={h.id}>
                                            {h.name}
                                            {!filters.category && h.category ? ` (${h.category})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}
                </section>

                {availableHabits.length === 0 ? (
                    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-10 text-center shadow-xs">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            <BarChart3 className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white mt-4">
                            No habit data to analyze yet
                        </h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1.5">
                            Create a habit and record completions to populate your 12-week heatmap, weekly/monthly
                            charts, and habit comparisons.
                        </p>
                        <Link
                            href="/"
                            className="inline-flex items-center mt-5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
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
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                    {overview.completions_7d}{' '}
                                    {overview.completions_7d === 1 ? 'completion' : 'completions'}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Last 30 Days</p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                    {overview.rate_30d}%
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                    {overview.completions_30d}{' '}
                                    {overview.completions_30d === 1 ? 'completion' : 'completions'}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                                    <span>All-Time Completions</span>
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
                                    <span>Top Active Streak</span>
                                </p>
                                <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                    {overview.best_current_streak}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                    {overview.best_streak_habit ?? 'Complete a habit to start'}
                                </p>
                            </div>
                        </section>

                        {/* 12-Week Calendar Heatmap */}
                        <section
                            aria-labelledby="heatmap-heading"
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2
                                        id="heatmap-heading"
                                        className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
                                    >
                                        <CalendarDays
                                            className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                                            aria-hidden="true"
                                        />
                                        <span>12-Week Activity Heatmap</span>
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Each square represents one day. Hover, click, or tab through cells to inspect
                                        daily totals.
                                    </p>
                                </div>

                                <div
                                    aria-label="Heatmap completion rate legend"
                                    className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400"
                                >
                                    {HEATMAP_LEVELS.map((item) => (
                                        <span key={item.level} className="inline-flex items-center gap-1">
                                            <span
                                                aria-hidden="true"
                                                className={`w-3.5 h-3.5 rounded-sm border ${item.classes}`}
                                            />
                                            <span>{item.label}</span>
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {!hasAnyCompletions ? (
                                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                    No completions recorded for this selection yet. As you complete habits, this 12-week
                                    heatmap will fill in day by day.
                                </div>
                            ) : (
                                <>
                                    <div className="overflow-x-auto pb-1">
                                        <div className="inline-flex gap-2 min-w-max">
                                            <div className="flex flex-col gap-1.5 pt-5 pr-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                {heatmap.weekday_headers.map((dayLabel) => (
                                                    <span key={dayLabel} className="h-5 leading-5">
                                                        {dayLabel}
                                                    </span>
                                                ))}
                                            </div>

                                            <div className="flex gap-1.5">
                                                {heatmap.weeks.map((week) => (
                                                    <div key={week.week_start} className="flex flex-col gap-1.5">
                                                        <span className="h-4 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                                            {week.month_label}
                                                        </span>
                                                        {week.days.map((day) => {
                                                            const levelDef = HEATMAP_LEVELS[day.level] ?? HEATMAP_LEVELS[0];
                                                            const selected = activeDay?.date === day.date;
                                                            const label = day.is_future
                                                                ? `${day.formatted_date}: upcoming`
                                                                : `${day.formatted_date}: ${day.completed} of ${day.scheduled} completed (${day.rate}%)`;
                                                            return (
                                                                <button
                                                                    key={day.date}
                                                                    type="button"
                                                                    disabled={day.is_future}
                                                                    onClick={() => setActiveDay(day)}
                                                                    onMouseEnter={() => setActiveDay(day)}
                                                                    onFocus={() => setActiveDay(day)}
                                                                    aria-label={label}
                                                                    title={label}
                                                                    className={`w-5 h-5 rounded-md border transition-transform ${
                                                                        day.is_future
                                                                            ? 'bg-transparent border-dashed border-slate-200 dark:border-slate-800 cursor-default'
                                                                            : `${levelDef.classes} hover:scale-110 cursor-pointer`
                                                                    } ${
                                                                        selected
                                                                            ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 dark:ring-offset-slate-900'
                                                                            : day.is_today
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
                                        className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700"
                                    >
                                        {activeDay ? (
                                            <span>
                                                <strong className="text-slate-900 dark:text-white">
                                                    {activeDay.formatted_date}:
                                                </strong>{' '}
                                                {activeDay.completed} completed
                                                {activeDay.scheduled > 0
                                                    ? ` of ${activeDay.scheduled} scheduled (${activeDay.rate}%)`
                                                    : ' (no habits scheduled)'}
                                            </span>
                                        ) : (
                                            <span>Select, hover, or focus any day square above to inspect its details.</span>
                                        )}
                                        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                            <span
                                                aria-hidden="true"
                                                className="w-2.5 h-2.5 rounded-xs ring-2 ring-indigo-500"
                                            />
                                            <span>Today</span>
                                        </span>
                                    </div>
                                </>
                            )}
                        </section>

                        {/* Weekly & Monthly Completion Trend Chart */}
                        <section
                            aria-labelledby="trend-chart-heading"
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-5"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2
                                        id="trend-chart-heading"
                                        className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2"
                                    >
                                        <TrendingUp
                                            className="w-4 h-4 text-indigo-600 dark:text-indigo-400"
                                            aria-hidden="true"
                                        />
                                        <span>Completion Trend</span>
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {chartRange === 'weekly'
                                            ? 'Completion percentage across the last 8 weeks'
                                            : 'Completion percentage across the last 6 months'}
                                    </p>
                                </div>

                                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChartRange('weekly');
                                            setActiveBar(null);
                                        }}
                                        aria-pressed={chartRange === 'weekly'}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                            chartRange === 'weekly'
                                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        Weekly (8w)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChartRange('monthly');
                                            setActiveBar(null);
                                        }}
                                        aria-pressed={chartRange === 'monthly'}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                            chartRange === 'monthly'
                                                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-600 dark:text-slate-300'
                                        }`}
                                    >
                                        Monthly (6m)
                                    </button>
                                </div>
                            </div>

                            {/* Chart Legend */}
                            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="inline-flex items-center gap-1.5">
                                    <span aria-hidden="true" className="w-3 h-3 rounded-xs bg-emerald-500" />
                                    <span>Goal met (&ge; {dailyGoalPercent}%)</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span aria-hidden="true" className="w-3 h-3 rounded-xs bg-indigo-500" />
                                    <span>Below goal</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Target className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                                    <span>Dashed line = {dailyGoalPercent}% daily goal</span>
                                </span>
                            </div>

                            {!hasAnyCompletions ? (
                                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                    Complete habits to visualize your weekly and monthly trends here.
                                </div>
                            ) : (
                                <>
                                    <div className="overflow-x-auto pb-1">
                                        <div className="relative min-w-[440px]">
                                            <div
                                                className="grid gap-2.5 sm:gap-3 items-end"
                                                style={{
                                                    gridTemplateColumns: `repeat(${chartBars.length}, minmax(0, 1fr))`,
                                                }}
                                            >
                                                {chartBars.map((bar) => {
                                                    const meetsGoal =
                                                        bar.rate >= dailyGoalPercent && bar.scheduled > 0;
                                                    const barTitle = `${bar.range_label ?? bar.full_label}: ${bar.completed} of ${bar.scheduled} (${bar.rate}%)`;
                                                    return (
                                                        <button
                                                            key={bar.label}
                                                            type="button"
                                                            onClick={() => setActiveBar(bar)}
                                                            onMouseEnter={() => setActiveBar(bar)}
                                                            onFocus={() => setActiveBar(bar)}
                                                            aria-label={barTitle}
                                                            title={barTitle}
                                                            className="flex flex-col items-center justify-end gap-1.5 group cursor-pointer rounded-xl p-1 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                                                        >
                                                            <span className="text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                                                                {bar.rate}%
                                                            </span>
                                                            <div className="relative w-full max-w-12 h-32 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-end overflow-hidden p-1">
                                                                <div
                                                                    aria-hidden="true"
                                                                    className="absolute inset-x-0 border-t border-dashed border-slate-400/70 dark:border-slate-500/80 pointer-events-none"
                                                                    style={{ bottom: `${dailyGoalPercent}%` }}
                                                                />
                                                                <div
                                                                    className={`w-full rounded-lg transition-all duration-300 ${
                                                                        meetsGoal
                                                                            ? 'bg-emerald-500 group-hover:bg-emerald-400'
                                                                            : bar.is_current
                                                                              ? 'bg-indigo-600 dark:bg-indigo-500'
                                                                              : 'bg-indigo-400/85 dark:bg-indigo-600/85'
                                                                    }`}
                                                                    style={{
                                                                        height: `${Math.max(bar.rate, bar.completed > 0 ? 8 : 0)}%`,
                                                                    }}
                                                                />
                                                            </div>
                                                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 text-center truncate w-full">
                                                                {bar.label}
                                                            </span>
                                                            <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                                                {bar.completed}/{bar.scheduled}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {activeBar && (
                                        <div
                                            aria-live="polite"
                                            className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3.5 py-2 border border-slate-200/70 dark:border-slate-700"
                                        >
                                            <strong className="text-slate-900 dark:text-white">
                                                {activeBar.range_label ?? activeBar.full_label}:
                                            </strong>{' '}
                                            {activeBar.completed} completed of {activeBar.scheduled} expected (
                                            {activeBar.rate}%)
                                            {activeBar.rate >= dailyGoalPercent && activeBar.scheduled > 0
                                                ? ' — Goal met'
                                                : ''}
                                        </div>
                                    )}
                                </>
                            )}
                        </section>

                        {/* Habit Comparison (Responsive Cards at <768px, Table at >=768px) */}
                        <section
                            aria-labelledby="comparison-heading"
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden"
                        >
                            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2
                                        id="comparison-heading"
                                        className="text-base font-semibold text-slate-900 dark:text-white"
                                    >
                                        Habit Comparison
                                    </h2>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        Compare 7-day activity, 30-day completion rate, and streaks across your habits.
                                    </p>
                                </div>
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                                    {comparison.length} {comparison.length === 1 ? 'habit' : 'habits'}
                                </span>
                            </div>

                            {comparison.length === 0 ? (
                                <div className="p-8 text-center">
                                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                        No habits match the selected filter.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => applyFilters('', '')}
                                        className="mt-3 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 cursor-pointer"
                                    >
                                        Show all habits
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Compact Stacked Cards for Small Windows (640px - 767px) */}
                                    <ul className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
                                        {comparison.map((row) => (
                                            <li key={row.id} className="p-4 space-y-2.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <Link
                                                                href={`/habits/${row.id}`}
                                                                className="font-semibold text-sm text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                                                            >
                                                                {row.name}
                                                            </Link>
                                                            {row.is_paused && <StatusBadge status="paused" />}
                                                            {row.category && (
                                                                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300">
                                                                    {row.category}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                                            {row.schedule_label}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white shrink-0">
                                                        {row.rate_30d}% (30d)
                                                    </span>
                                                </div>

                                                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${
                                                            row.rate_30d >= dailyGoalPercent
                                                                ? 'bg-emerald-500'
                                                                : 'bg-indigo-500'
                                                        }`}
                                                        style={{ width: `${row.rate_30d}%` }}
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                                                    <span className="tabular-nums">
                                                        7d: <strong>{row.completions_7d}</strong>
                                                    </span>
                                                    <span className="font-medium text-orange-600 dark:text-orange-400 tabular-nums">
                                                        Streak: {row.current_streak} {row.streak_unit}
                                                    </span>
                                                    <span className="tabular-nums">
                                                        Best: {row.longest_streak} {row.streak_unit}
                                                    </span>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>

                                    {/* Full Table for Desktop Widths (>=768px) */}
                                    <div className="hidden md:block overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                                <tr>
                                                    <th scope="col" className="px-5 py-3 font-semibold">
                                                        Habit
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 font-semibold">
                                                        Schedule
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 font-semibold">
                                                        7d Done
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 font-semibold">
                                                        30d Rate
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 font-semibold">
                                                        Current Streak
                                                    </th>
                                                    <th scope="col" className="px-4 py-3 font-semibold">
                                                        Best
                                                    </th>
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
                                                                {row.is_paused && <StatusBadge status="paused" />}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                            {row.schedule_label}
                                                        </td>
                                                        <td className="px-4 py-3.5 tabular-nums text-slate-700 dark:text-slate-200">
                                                            {row.completions_7d}
                                                        </td>
                                                        <td className="px-4 py-3.5">
                                                            <div className="flex items-center gap-2.5 min-w-[120px]">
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
                                </>
                            )}
                        </section>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
