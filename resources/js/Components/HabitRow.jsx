import { Link, router } from '@inertiajs/react';
import { Bell, BellOff, Calendar, Check, ChevronRight, Clock, Flame, RotateCcw } from 'lucide-react';
import { useState } from 'react';

export default function HabitRow({ habit }) {
    const [toggling, setToggling] = useState(false);
    const [togglingReminder, setTogglingReminder] = useState(false);

    const handleToggle = () => {
        if (!habit.scheduled_today || toggling) return;

        setToggling(true);
        router.post(
            `/habits/${habit.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setToggling(false),
            }
        );
    };

    const handleToggleReminder = () => {
        if (!habit.reminder || togglingReminder) return;

        setTogglingReminder(true);
        router.patch(
            `/habits/${habit.id}/reminder/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setTogglingReminder(false),
            }
        );
    };

    const statusBadge = () => {
        if (habit.starts_in_future) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                    <Clock className="w-3 h-3" />
                    Starts {habit.start_date_formatted}
                </span>
            );
        }

        if (!habit.scheduled_today) {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                    Rest day
                </span>
            );
        }

        if (habit.completed_today) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                    <Check className="w-3 h-3" />
                    Completed
                </span>
            );
        }

        return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/70">
                Not completed
            </span>
        );
    };

    return (
        <div
            className={`group flex items-center gap-4 p-4 rounded-2xl border bg-white transition-all ${
                habit.completed_today
                    ? 'border-emerald-200/90 bg-emerald-50/25'
                    : 'border-slate-200/90 hover:border-slate-300'
            }`}
        >
            {/* Today's completion checkbox / toggle */}
            <button
                type="button"
                onClick={handleToggle}
                disabled={!habit.scheduled_today || toggling}
                aria-label={
                    !habit.scheduled_today
                        ? `${habit.name} is not scheduled today`
                        : habit.completed_today
                          ? `Undo completion for ${habit.name}`
                          : `Mark ${habit.name} complete for today`
                }
                title={
                    !habit.scheduled_today
                        ? 'Not scheduled today'
                        : habit.completed_today
                          ? 'Click to undo today'
                          : 'Mark complete for today'
                }
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all ${
                    !habit.scheduled_today
                        ? 'border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed'
                        : habit.completed_today
                          ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600 hover:border-emerald-600 shadow-xs cursor-pointer'
                          : 'border-slate-300 bg-white text-transparent hover:border-indigo-500 hover:bg-indigo-50/60 cursor-pointer'
                } ${toggling ? 'opacity-60' : ''}`}
            >
                <Check className="w-5 h-5 stroke-[2.75]" />
            </button>

            {/* Main habit info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                        href={`/habits/${habit.id}`}
                        className={`text-base font-semibold tracking-tight hover:text-indigo-600 transition-colors truncate ${
                            habit.completed_today ? 'text-slate-700' : 'text-slate-900'
                        }`}
                    >
                        {habit.name}
                    </Link>
                    {statusBadge()}
                </div>

                {habit.description && (
                    <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">{habit.description}</p>
                )}

                <div className="flex items-center gap-3 mt-2 flex-wrap text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {habit.schedule_label}
                    </span>

                    <span
                        className={`inline-flex items-center gap-1 font-medium ${
                            habit.current_streak > 0 ? 'text-orange-600' : 'text-slate-400'
                        }`}
                    >
                        <Flame className="w-3.5 h-3.5" />
                        {habit.current_streak} {habit.current_streak === 1 ? 'day' : 'days'} streak
                    </span>

                    {habit.longest_streak > 0 && (
                        <span className="text-slate-400">Best: {habit.longest_streak}</span>
                    )}

                    {habit.reminder && (
                        <button
                            type="button"
                            onClick={handleToggleReminder}
                            disabled={togglingReminder}
                            title={
                                habit.reminder.enabled
                                    ? `Reminder on (${habit.reminder.formatted_time}, ${habit.reminder.repeat_label}) — click to pause`
                                    : `Reminder paused (${habit.reminder.formatted_time}) — click to turn on`
                            }
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                                habit.reminder.enabled
                                    ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                    : 'bg-slate-100 text-slate-400 hover:text-slate-600'
                            }`}
                        >
                            {habit.reminder.enabled ? (
                                <Bell className="w-3 h-3" />
                            ) : (
                                <BellOff className="w-3 h-3" />
                            )}
                            <span>
                                {habit.reminder.formatted_time}
                                {!habit.reminder.enabled && ' (Off)'}
                            </span>
                        </button>
                    )}
                </div>
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2 shrink-0">
                {habit.scheduled_today && (
                    <button
                        type="button"
                        onClick={handleToggle}
                        disabled={toggling}
                        className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            habit.completed_today
                                ? 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-100'
                                : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100'
                        }`}
                    >
                        {habit.completed_today ? (
                            <>
                                <RotateCcw className="w-3.5 h-3.5" />
                                Undo
                            </>
                        ) : (
                            <>
                                <Check className="w-3.5 h-3.5" />
                                Mark complete
                            </>
                        )}
                    </button>
                )}

                <Link
                    href={`/habits/${habit.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                    title="View history & details"
                >
                    <span className="hidden md:inline">History</span>
                    <ChevronRight className="w-4 h-4" />
                </Link>
            </div>
        </div>
    );
}
