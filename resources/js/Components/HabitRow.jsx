import { Link, router } from '@inertiajs/react';
import {
    Bell,
    BellOff,
    Calendar,
    Check,
    ChevronRight,
    Clock,
    Flame,
    MessageSquarePlus,
    PauseCircle,
    Play,
    RotateCcw,
    Tag,
} from 'lucide-react';
import { useState } from 'react';

export default function HabitRow({ habit }) {
    const [toggling, setToggling] = useState(false);
    const [togglingReminder, setTogglingReminder] = useState(false);
    const [resuming, setResuming] = useState(false);
    const [editingNote, setEditingNote] = useState(false);
    const [noteText, setNoteText] = useState(habit.today_note ?? '');
    const [savingNote, setSavingNote] = useState(false);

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

    const handleResume = () => {
        if (resuming) return;
        setResuming(true);
        router.post(
            `/habits/${habit.id}/resume`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setResuming(false),
            }
        );
    };

    const handleSaveNote = (event) => {
        event.preventDefault();
        if (savingNote) return;

        setSavingNote(true);
        router.patch(
            `/habits/${habit.id}/note`,
            { note: noteText },
            {
                preserveScroll: true,
                onSuccess: () => setEditingNote(false),
                onFinish: () => setSavingNote(false),
            }
        );
    };

    const streakUnitLabel =
        habit.streak_unit === 'weeks'
            ? habit.current_streak === 1
                ? 'week'
                : 'weeks'
            : habit.current_streak === 1
              ? 'day'
              : 'days';

    const statusBadge = () => {
        if (habit.is_paused) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <PauseCircle className="w-3 h-3" aria-hidden="true" />
                    Paused
                </span>
            );
        }

        if (habit.starts_in_future) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    Starts {habit.start_date_formatted}
                </span>
            );
        }

        if (!habit.scheduled_today) {
            return (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    Rest day
                </span>
            );
        }

        if (habit.completed_today) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Completed
                </span>
            );
        }

        if (habit.weekly_progress?.goal_met) {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                    Weekly goal met ({habit.weekly_progress.completed}/{habit.weekly_progress.target})
                </span>
            );
        }

        return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800">
                Not completed
            </span>
        );
    };

    return (
        <div
            className={`group rounded-2xl border bg-white dark:bg-slate-900 transition-all ${
                habit.completed_today
                    ? 'border-emerald-200/90 dark:border-emerald-800/80 bg-emerald-50/25 dark:bg-emerald-950/20'
                    : habit.is_paused
                      ? 'border-slate-200/70 dark:border-slate-800/70 opacity-85'
                      : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
        >
            <div className="flex items-center gap-3.5 sm:gap-4 p-4">
                {/* Today's completion checkbox / toggle */}
                <button
                    type="button"
                    onClick={handleToggle}
                    disabled={!habit.scheduled_today || toggling}
                    aria-pressed={habit.completed_today}
                    aria-label={
                        habit.is_paused
                            ? `${habit.name} is paused`
                            : !habit.scheduled_today
                              ? `${habit.name} is not scheduled today`
                              : habit.completed_today
                                ? `Undo completion for ${habit.name}`
                                : `Mark ${habit.name} complete for today`
                    }
                    title={
                        habit.is_paused
                            ? 'Paused — resume to record completions'
                            : !habit.scheduled_today
                              ? 'Not scheduled today'
                              : habit.completed_today
                                ? 'Click to undo today'
                                : 'Mark complete for today'
                    }
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all ${
                        !habit.scheduled_today
                            ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed'
                            : habit.completed_today
                              ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600 hover:border-emerald-600 shadow-xs cursor-pointer'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-transparent hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/40 cursor-pointer'
                    } ${toggling ? 'opacity-60' : ''}`}
                >
                    <Check className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
                </button>

                {/* Main habit info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <Link
                            href={`/habits/${habit.id}`}
                            className={`text-base font-semibold tracking-tight hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate ${
                                habit.completed_today
                                    ? 'text-slate-700 dark:text-slate-200'
                                    : 'text-slate-900 dark:text-white'
                            }`}
                        >
                            {habit.name}
                        </Link>
                        {statusBadge()}
                        {habit.category && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                                <Tag className="w-2.5 h-2.5" aria-hidden="true" />
                                {habit.category}
                            </span>
                        )}
                    </div>

                    {habit.description && (
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                            {habit.description}
                        </p>
                    )}

                    <div className="flex items-center gap-3 mt-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            {habit.schedule_label}
                        </span>

                        {habit.weekly_progress && !habit.is_paused && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                                {habit.weekly_progress.completed}/{habit.weekly_progress.target} this week
                            </span>
                        )}

                        <span
                            className={`inline-flex items-center gap-1 font-medium ${
                                habit.current_streak > 0
                                    ? 'text-orange-600 dark:text-orange-400'
                                    : 'text-slate-400 dark:text-slate-500'
                            }`}
                        >
                            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                            {habit.current_streak} {streakUnitLabel} streak
                        </span>

                        {habit.longest_streak > 0 && (
                            <span className="text-slate-400 dark:text-slate-500">Best: {habit.longest_streak}</span>
                        )}

                        {habit.reminder && !habit.is_paused && (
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
                                        ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                                }`}
                            >
                                {habit.reminder.enabled ? (
                                    <Bell className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                    <BellOff className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span>
                                    {habit.reminder.formatted_time}
                                    {!habit.reminder.enabled && ' (Off)'}
                                </span>
                            </button>
                        )}
                    </div>

                    {habit.completed_today && habit.today_note && !editingNote && (
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg inline-block">
                            Note: {habit.today_note}
                        </p>
                    )}
                </div>

                {/* Right actions */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {habit.is_paused ? (
                        <button
                            type="button"
                            onClick={handleResume}
                            disabled={resuming}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
                        >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Resume</span>
                        </button>
                    ) : (
                        habit.scheduled_today && (
                            <>
                                {habit.completed_today && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setNoteText(habit.today_note ?? '');
                                            setEditingNote(!editingNote);
                                        }}
                                        aria-label={habit.today_note ? `Edit today's note for ${habit.name}` : `Add note for ${habit.name}`}
                                        title={habit.today_note ? 'Edit note' : 'Add a short note'}
                                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                    >
                                        <MessageSquarePlus className="w-4 h-4" />
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={handleToggle}
                                    disabled={toggling}
                                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        habit.completed_today
                                            ? 'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                                            : 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900'
                                    }`}
                                >
                                    {habit.completed_today ? (
                                        <>
                                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                            Undo
                                        </>
                                    ) : (
                                        <>
                                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                            Mark complete
                                        </>
                                    )}
                                </button>
                            </>
                        )
                    )}

                    <Link
                        href={`/habits/${habit.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="View history & details"
                    >
                        <span className="hidden md:inline">History</span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {editingNote && habit.completed_today && (
                <form
                    onSubmit={handleSaveNote}
                    className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2"
                >
                    <label htmlFor={`note-${habit.id}`} className="sr-only">
                        Completion note for {habit.name}
                    </label>
                    <input
                        id={`note-${habit.id}`}
                        type="text"
                        maxLength={280}
                        autoFocus
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Add an optional short note about today..."
                        className="flex-1 min-w-[200px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                    />
                    <button
                        type="submit"
                        disabled={savingNote}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                        {savingNote ? 'Saving...' : 'Save Note'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setEditingNote(false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        Cancel
                    </button>
                </form>
            )}
        </div>
    );
}
