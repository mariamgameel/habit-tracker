import { Sparkles, Target } from 'lucide-react';

export default function DailySummaryCard({ summary }) {
    const { formatted_date, completed, total, percentage, daily_goal_percent = 80, goal_met = false } = summary;
    const allDone = total > 0 && completed === total;

    return (
        <section
            aria-label="Daily progress summary"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs"
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Daily Summary &middot; {formatted_date}
                    </p>
                    <h1 className="text-xl font-semibold text-slate-900 dark:text-white mt-1">
                        {total === 0 ? (
                            'No habits remaining for today'
                        ) : (
                            <>
                                {completed} of {total} {total === 1 ? 'habit' : 'habits'} completed today
                            </>
                        )}
                    </h1>
                    {allDone ? (
                        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                            <Sparkles className="w-4 h-4" aria-hidden="true" />
                            All scheduled habits finished for today!
                        </p>
                    ) : goal_met ? (
                        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400 mt-1">
                            <Target className="w-4 h-4" aria-hidden="true" />
                            Daily goal ({daily_goal_percent}%) reached!
                        </p>
                    ) : total > 0 ? (
                        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-1">
                            <Target className="w-3.5 h-3.5" aria-hidden="true" />
                            Daily goal: {daily_goal_percent}%
                        </p>
                    ) : null}
                </div>

                <div className="flex items-center gap-3">
                    <div
                        className={`px-3.5 py-2 rounded-xl border text-right ${
                            allDone || goal_met
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                        }`}
                    >
                        <div className="text-2xl font-bold leading-none tabular-nums">{percentage}%</div>
                        <div className="text-[11px] font-medium opacity-75 mt-0.5">Completed</div>
                    </div>
                </div>
            </div>

            <div className="mt-4 relative">
                <div
                    role="progressbar"
                    aria-valuenow={percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Daily habit completion progress"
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
                        className="absolute top-0 h-2.5 w-0.5 bg-slate-400/70 dark:bg-slate-500"
                        style={{ left: `${daily_goal_percent}%` }}
                    />
                )}
            </div>
        </section>
    );
}
