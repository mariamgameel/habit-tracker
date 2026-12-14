import { CheckCircle2, Sparkles, Target } from 'lucide-react';

export default function DailySummaryCard({ summary }) {
    const { formatted_date, completed, total, percentage, daily_goal_percent = 80, goal_met = false } = summary;
    const allDone = total > 0 && completed === total;

    return (
        <section
            aria-label="Daily progress summary"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs"
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Daily Summary &middot; {formatted_date}
                    </p>
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                        {total === 0 ? (
                            'No habits remaining for today'
                        ) : (
                            <>
                                {completed} of {total} {total === 1 ? 'habit' : 'habits'} completed today
                            </>
                        )}
                    </h1>
                    {allDone ? (
                        <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>All scheduled habits finished for today!</span>
                        </p>
                    ) : goal_met ? (
                        <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Daily goal ({daily_goal_percent}%) reached!</span>
                        </p>
                    ) : total > 0 ? (
                        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                            <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Daily goal target: {daily_goal_percent}%</span>
                        </p>
                    ) : null}
                </div>

                <div
                    className={`px-3.5 py-2.5 rounded-xl border text-right shrink-0 ${
                        allDone || goal_met
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                >
                    <div className="text-2xl font-bold leading-none tabular-nums">{percentage}%</div>
                    <div className="text-[11px] font-medium opacity-80 mt-0.5">Today</div>
                </div>
            </div>

            <div className="mt-4 space-y-1.5">
                <div className="relative">
                    <div
                        role="progressbar"
                        aria-valuenow={percentage}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Daily habit completion progress: ${percentage} percent, goal ${daily_goal_percent} percent`}
                        className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                    >
                        <div
                            className={`h-full rounded-full transition-all duration-300 ${
                                allDone || goal_met ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                        />
                    </div>
                    {total > 0 && daily_goal_percent < 100 && (
                        <div
                            aria-hidden="true"
                            title={`Daily goal: ${daily_goal_percent}%`}
                            className="absolute -top-0.5 h-3.5 w-0.5 rounded-full bg-slate-400 dark:bg-slate-500"
                            style={{ left: `${daily_goal_percent}%` }}
                        />
                    )}
                </div>

                {total > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>0%</span>
                        <span>Goal {daily_goal_percent}%</span>
                        <span>100%</span>
                    </div>
                )}
            </div>
        </section>
    );
}
