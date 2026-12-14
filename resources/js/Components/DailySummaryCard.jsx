import { CheckCircle2, Sparkles } from 'lucide-react';

export default function DailySummaryCard({ summary }) {
    const { formatted_date, completed, total, percentage } = summary;
    const allDone = total > 0 && completed === total;

    return (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                        Daily Summary &middot; {formatted_date}
                    </p>
                    <h1 className="text-xl font-semibold text-slate-900 mt-1">
                        {total === 0 ? (
                            'No habits scheduled for today'
                        ) : (
                            <>
                                {completed} of {total} {total === 1 ? 'habit' : 'habits'} completed today
                            </>
                        )}
                    </h1>
                    {allDone && (
                        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 mt-1">
                            <Sparkles className="w-4 h-4" />
                            All scheduled habits finished for today!
                        </p>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <div
                        className={`px-3.5 py-2 rounded-xl border text-right ${
                            allDone
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                    >
                        <div className="text-2xl font-bold leading-none tabular-nums">{percentage}%</div>
                        <div className="text-[11px] font-medium opacity-75 mt-0.5">Completed</div>
                    </div>
                </div>
            </div>

            <div className="mt-4">
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all duration-300 ${
                            allDone ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>
        </section>
    );
}
