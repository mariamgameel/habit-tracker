import { Link, router } from '@inertiajs/react';
import {
    Bell,
    BellOff,
    Calendar,
    Check,
    ChevronRight,
    Flame,
    MessageSquare,
    MessageSquarePlus,
    PauseCircle,
    Play,
    RotateCcw,
    Tag,
} from 'lucide-react';
import { useState } from 'react';
import StatusBadge from './StatusBadge';

export default function HabitRow({ habit }) {
    const [toggling, setToggling] = useState(false);
    const [togglingReminder, setTogglingReminder] = useState(false);
    const [pausing, setPausing] = useState(false);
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

    const handlePauseOrResume = () => {
        if (pausing) return;

        setPausing(true);
        router.post(
            `/habits/${habit.id}/${habit.is_paused ? 'resume' : 'pause'}`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setPausing(false),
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

    const renderStatusBadge = () => {
        if (habit.is_paused) {
            return <StatusBadge status="paused" />;
        }
        if (habit.starts_in_future) {
            return <StatusBadge status="upcoming" label={`Starts ${habit.start_date_formatted}`} />;
        }
        if (!habit.scheduled_today) {
            return <StatusBadge status="rest" />;
        }
        if (habit.completed_today) {
            return <StatusBadge status="completed" />;
        }
        if (habit.weekly_progress?.goal_met) {
            return (
                <StatusBadge
                    status="goal_met"
                    label={`Goal met (${habit.weekly_progress.completed}/${habit.weekly_progress.target})`}
                />
            );
        }

        return <StatusBadge status="pending" />;
    };

    return (
        <article
            aria-label={habit.name}
            className={`group rounded-2xl border bg-white dark:bg-slate-900 transition-all shadow-2xs ${
                habit.completed_today
                    ? 'border-emerald-200/90 dark:border-emerald-800/80 bg-emerald-50/20 dark:bg-emerald-950/20'
                    : habit.is_paused
                      ? 'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/70'
                      : 'border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
        >
            <div className="flex items-start sm:items-center gap-3.5 p-4">
                {/* Completion Checkbox */}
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
                    className={`mt-0.5 sm:mt-0 w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all ${
                        !habit.scheduled_today
                            ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed'
                            : habit.completed_today
                              ? 'border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600 hover:border-emerald-600 shadow-xs cursor-pointer'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-transparent hover:border-indigo-500 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/40 cursor-pointer'
                    } ${toggling ? 'opacity-60' : ''}`}
                >
                    <Check className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
                </button>

                {/* Habit Content */}
                <div className="flex-1 min-w-0">
                    {/* Line 1: Name + Status + Category */}
                    <div className="flex items-center gap-2 flex-wrap">
                        <Link
                            href={`/habits/${habit.id}`}
                            className={`text-sm sm:text-base font-semibold tracking-tight hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors ${
                                habit.completed_today
                                    ? 'text-slate-700 dark:text-slate-200'
                                    : 'text-slate-900 dark:text-white'
                            }`}
                        >
                            {habit.name}
                        </Link>
                        {renderStatusBadge()}
                        {habit.category && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                                <Tag className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                <span>{habit.category}</span>
                            </span>
                        )}
                    </div>

                    {/* Line 2: Description */}
                    {habit.description && (
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 line-clamp-1">
                            {habit.description}
                        </p>
                    )}

                    {/* Line 3: Compact Metadata Row */}
                    <div className="flex items-center gap-x-3 gap-y-1.5 mt-2 flex-wrap text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span>{habit.schedule_label}</span>
                        </span>

                        {habit.weekly_progress && !habit.is_paused && (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold tabular-nums">
                                <span>
                                    {habit.weekly_progress.completed}/{habit.weekly_progress.target} this week
                                </span>
                            </span>
                        )}

                        <span
                            className={`inline-flex items-center gap-1 font-medium ${
                                habit.current_streak > 0
                                    ? 'text-orange-600 dark:text-orange-400'
                                    : 'text-slate-500 dark:text-slate-500'
                            }`}
                        >
                            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="tabular-nums">
                                {habit.current_streak} {streakUnitLabel}
                            </span>
                            {habit.longest_streak > 0 && (
                                <span className="text-slate-400 dark:text-slate-500 font-normal">
                                    (best {habit.longest_streak})
                                </span>
                            )}
                        </span>

                        {habit.reminder && !habit.is_paused && (
                            <button
                                type="button"
                                onClick={handleToggleReminder}
                                disabled={togglingReminder}
                                aria-label={
                                    habit.reminder.enabled
                                        ? `Pause ${habit.reminder.formatted_time} reminder for ${habit.name}`
                                        : `Enable ${habit.reminder.formatted_time} reminder for ${habit.name}`
                                }
                                title={
                                    habit.reminder.enabled
                                        ? `Reminder active (${habit.reminder.formatted_time}, ${habit.reminder.repeat_label}) — click to pause`
                                        : `Reminder paused (${habit.reminder.formatted_time}) — click to enable`
                                }
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium transition-colors cursor-pointer ${
                                    habit.reminder.enabled
                                        ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                            >
                                {habit.reminder.enabled ? (
                                    <Bell className="w-3 h-3 shrink-0" aria-hidden="true" />
                                ) : (
                                    <BellOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                                )}
                                <span>
                                    {habit.reminder.formatted_time}
                                    {!habit.reminder.enabled && ' · Off'}
                                </span>
                            </button>
                        )}
                    </div>

                    {/* Line 4: Today's Completion Note Preview */}
                    {habit.completed_today && habit.today_note && !editingNote && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg max-w-xl">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{habit.today_note}</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setNoteText(habit.today_note ?? '');
                                    setEditingNote(true);
                                }}
                                className="ml-auto text-indigo-600 dark:text-indigo-400 font-semibold hover:underline shrink-0 cursor-pointer"
                            >
                                Edit
                            </button>
                        </div>
                    )}
                </div>

                {/* Right Action Cluster (Uncluttered) */}
                <div className="flex items-center gap-1.5 shrink-0">
                    {habit.is_paused ? (
                        <button
                            type="button"
                            onClick={handlePauseOrResume}
                            disabled={pausing}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 border border-indigo-200/70 dark:border-indigo-800 transition-colors cursor-pointer"
                        >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Resume</span>
                        </button>
                    ) : (
                        <>
                            {habit.scheduled_today && habit.completed_today && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setNoteText(habit.today_note ?? '');
                                        setEditingNote(!editingNote);
                                    }}
                                    aria-label={
                                        habit.today_note
                                            ? `Edit today's note for ${habit.name}`
                                            : `Add completion note for ${habit.name}`
                                    }
                                    title={habit.today_note ? 'Edit note' : 'Add completion note'}
                                    className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                        editingNote || habit.today_note
                                            ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60'
                                            : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                                </button>
                            )}

                            {habit.scheduled_today && (
                                <button
                                    type="button"
                                    onClick={handleToggle}
                                    disabled={toggling}
                                    className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                        habit.completed_today
                                            ? 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                                            : 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900'
                                    }`}
                                >
                                    {habit.completed_today ? (
                                        <>
                                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Undo</span>
                                        </>
                                    ) : (
                                        <>
                                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                            <span>Complete</span>
                                        </>
                                    )}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handlePauseOrResume}
                                disabled={pausing}
                                aria-label={`Pause ${habit.name}`}
                                title="Pause habit without losing history"
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                <PauseCircle className="w-4 h-4" aria-hidden="true" />
                            </button>
                        </>
                    )}

                    <Link
                        href={`/habits/${habit.id}`}
                        aria-label={`View details and history for ${habit.name}`}
                        title="Details & history"
                        className="inline-flex items-center gap-0.5 px-2 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        <span className="hidden lg:inline">Details</span>
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                </div>
            </div>

            {/* Inline Completion Note Editor */}
            {editingNote && habit.completed_today && (
                <form
                    onSubmit={handleSaveNote}
                    className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 rounded-b-2xl flex flex-wrap items-center gap-2"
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
                        placeholder="Add an optional short note about today (e.g., pages read, distance)..."
                        className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                    />
                    <span className="text-[11px] text-slate-400 tabular-nums">{noteText.length}/280</span>
                    <button
                        type="submit"
                        disabled={savingNote}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                    >
                        {savingNote ? 'Saving...' : 'Save'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setEditingNote(false)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        Cancel
                    </button>
                </form>
            )}
        </article>
    );
}
