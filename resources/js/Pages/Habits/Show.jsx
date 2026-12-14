import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    Bell,
    BellOff,
    Calendar,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Flame,
    MessageSquare,
    PauseCircle,
    Pencil,
    Play,
    RotateCcw,
    Send,
    Tag,
    Trash2,
    Trophy,
    XCircle,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import ConfirmDeleteModal from '../../Components/ConfirmDeleteModal';
import HabitFormModal from '../../Components/HabitFormModal';
import ReminderFormModal from '../../Components/ReminderFormModal';
import StatusBadge from '../../Components/StatusBadge';

export default function Show({ habit, history, today }) {
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showReminderModal, setShowReminderModal] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [toggling, setToggling] = useState(false);
    const [pauseBusy, setPauseBusy] = useState(false);
    const [reminderBusy, setReminderBusy] = useState(false);
    const [editingDateNote, setEditingDateNote] = useState(null);
    const [noteDraft, setNoteDraft] = useState('');
    const [savingNote, setSavingNote] = useState(false);

    const goToMonth = (year, month) => {
        router.get(
            `/habits/${habit.id}`,
            { year, month },
            {
                preserveScroll: true,
                preserveState: true,
            }
        );
    };

    const handleToggleToday = () => {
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

    const handlePauseToggle = () => {
        if (pauseBusy) return;

        setPauseBusy(true);
        router.post(
            `/habits/${habit.id}/${habit.is_paused ? 'resume' : 'pause'}`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setPauseBusy(false),
            }
        );
    };

    const handleDelete = () => {
        setDeleting(true);
        router.delete(`/habits/${habit.id}`, {
            onFinish: () => {
                setDeleting(false);
                setShowDeleteModal(false);
            },
        });
    };

    const handleToggleReminder = () => {
        if (reminderBusy) return;

        setReminderBusy(true);
        router.patch(
            `/habits/${habit.id}/reminder/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setReminderBusy(false),
            }
        );
    };

    const handleSnooze = (minutes) => {
        if (reminderBusy) return;

        setReminderBusy(true);
        router.post(
            `/habits/${habit.id}/reminder/snooze`,
            { minutes },
            {
                preserveScroll: true,
                onFinish: () => setReminderBusy(false),
            }
        );
    };

    const handleRemoveReminder = () => {
        if (reminderBusy) return;

        setReminderBusy(true);
        router.delete(`/habits/${habit.id}/reminder`, {
            preserveScroll: true,
            onFinish: () => setReminderBusy(false),
        });
    };

    const handleTestNotification = () => {
        if (reminderBusy) return;

        setReminderBusy(true);
        router.post(
            `/habits/${habit.id}/reminder/test`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setReminderBusy(false),
            }
        );
    };

    const handleSaveHistoryNote = (event, dateString) => {
        event.preventDefault();
        if (savingNote) return;

        setSavingNote(true);
        router.patch(
            `/habits/${habit.id}/note`,
            { completed_date: dateString, note: noteDraft },
            {
                preserveScroll: true,
                onSuccess: () => setEditingDateNote(null),
                onFinish: () => setSavingNote(false),
            }
        );
    };

    const streakUnit = habit.streak_unit === 'weeks' ? 'week' : 'day';
    const currentStreakLabel = habit.current_streak === 1 ? streakUnit : `${streakUnit}s`;
    const longestStreakLabel = habit.longest_streak === 1 ? streakUnit : `${streakUnit}s`;

    const headerActions = (
        <div className="flex items-center gap-1.5 sm:gap-2">
            <button
                type="button"
                onClick={handlePauseToggle}
                disabled={pauseBusy}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                    habit.is_paused
                        ? 'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
                        : 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
            >
                {habit.is_paused ? (
                    <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Resume</span>
                    </>
                ) : (
                    <>
                        <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pause</span>
                    </>
                )}
            </button>
            <button
                type="button"
                onClick={() => setShowEditModal(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
            </button>
            <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                aria-label={`Delete ${habit.name}`}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900 border border-rose-200/70 dark:border-rose-800 transition-colors cursor-pointer"
            >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Delete</span>
            </button>
        </div>
    );

    const renderDayStatus = (day) => {
        if (day.status === 'pending') {
            return <StatusBadge status="pending" label="Not completed yet" size="md" />;
        }

        return <StatusBadge status={day.status} size="md" />;
    };

    return (
        <AppLayout backHref="/" backLabel="All Habits" headerAction={headerActions}>
            <Head title={habit.name} />

            <div className="space-y-6">
                {/* Paused Notice Banner */}
                {habit.is_paused && (
                    <div
                        role="status"
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                    >
                        <div className="flex items-center gap-2.5">
                            <PauseCircle className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                            <span>
                                This habit is paused. Days while paused won&apos;t break your streak and reminders are
                                muted until you resume.
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handlePauseToggle}
                            disabled={pauseBusy}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer shrink-0"
                        >
                            <Play className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Resume Habit</span>
                        </button>
                    </div>
                )}

                {/* Habit Summary Header */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-2 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                                    {habit.name}
                                </h1>
                                {habit.is_paused && <StatusBadge status="paused" />}
                                {habit.category && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60">
                                        <Tag className="w-3 h-3" aria-hidden="true" />
                                        {habit.category}
                                    </span>
                                )}
                            </div>
                            {habit.description && (
                                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                                    {habit.description}
                                </p>
                            )}
                            <div className="flex items-center gap-2.5 pt-0.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium">
                                    <Calendar className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                                    {habit.schedule_label}
                                </span>
                                {habit.weekly_progress && !habit.is_paused && (
                                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-semibold tabular-nums">
                                        This week: {habit.weekly_progress.completed} / {habit.weekly_progress.target}
                                    </span>
                                )}
                                <span>Started {habit.start_date_formatted}</span>
                            </div>
                        </div>

                        {habit.scheduled_today && !habit.is_paused && (
                            <button
                                type="button"
                                onClick={handleToggleToday}
                                disabled={toggling}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer shrink-0 ${
                                    habit.completed_today
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900'
                                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                                }`}
                            >
                                {habit.completed_today ? (
                                    <>
                                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                                        <span>Completed Today (Undo)</span>
                                    </>
                                ) : (
                                    <>
                                        <Check className="w-4 h-4" aria-hidden="true" />
                                        <span>Mark Complete Today</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                        <div className="p-3.5 rounded-xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/60">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-orange-700 dark:text-orange-400">
                                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                                Current Streak
                            </div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                {habit.current_streak}
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">
                                    {currentStreakLabel}
                                </span>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/60">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                                Longest Streak
                            </div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                {habit.longest_streak}
                                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">
                                    {longestStreakLabel}
                                </span>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/60">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Total Completed
                            </div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                {habit.total_completions}
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">Month Rate</div>
                            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                                {history.completion_rate !== null ? `${history.completion_rate}%` : '—'}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Desktop Reminder Card */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                    habit.reminder?.enabled && !habit.is_paused
                                        ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400'
                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                                }`}
                            >
                                {habit.reminder?.enabled && !habit.is_paused ? (
                                    <Bell className="w-5 h-5" aria-hidden="true" />
                                ) : (
                                    <BellOff className="w-5 h-5" aria-hidden="true" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                                        Desktop Reminder
                                    </h2>
                                    {habit.reminder &&
                                        (habit.is_paused ? (
                                            <StatusBadge status="paused" label="Muted while paused" />
                                        ) : habit.reminder.enabled ? (
                                            <StatusBadge status="completed" label="Active" />
                                        ) : (
                                            <StatusBadge status="paused" label="Off" />
                                        ))}
                                    {habit.reminder?.snoozed_until && (
                                        <StatusBadge
                                            status="pending"
                                            label={`Snoozed until ${habit.reminder.snoozed_until}`}
                                        />
                                    )}
                                </div>
                                {habit.reminder ? (
                                    <>
                                        <p className="text-sm text-slate-700 dark:text-slate-200 font-medium mt-1">
                                            {habit.reminder.formatted_time} &middot; {habit.reminder.repeat_label}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            Delivers while the app is open and is skipped if already completed that day.
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                                        Get a desktop notification at your chosen time on selected days.
                                    </p>
                                )}
                            </div>
                        </div>

                        {habit.reminder ? (
                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={habit.reminder.enabled}
                                    aria-label={habit.reminder.enabled ? 'Turn reminder off' : 'Turn reminder on'}
                                    disabled={reminderBusy}
                                    onClick={handleToggleReminder}
                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors mr-1 ${
                                        habit.reminder.enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
                                    } ${reminderBusy ? 'opacity-60' : ''}`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                                            habit.reminder.enabled ? 'translate-x-5' : 'translate-x-0'
                                        }`}
                                    />
                                </button>

                                <button
                                    type="button"
                                    onClick={handleTestNotification}
                                    disabled={reminderBusy}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 disabled:opacity-60 transition-colors cursor-pointer"
                                >
                                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Test</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowReminderModal(true)}
                                    disabled={reminderBusy}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                >
                                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Edit</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleRemoveReminder}
                                    disabled={reminderBusy}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Remove</span>
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowReminderModal(true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition-colors cursor-pointer"
                            >
                                <Bell className="w-4 h-4" aria-hidden="true" />
                                <span>Set Reminder</span>
                            </button>
                        )}
                    </div>

                    {habit.reminder && habit.reminder.enabled && !habit.is_paused && !habit.completed_today && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 flex-wrap text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                Remind me later:
                            </span>
                            {[15, 30, 60].map((mins) => (
                                <button
                                    key={mins}
                                    type="button"
                                    disabled={reminderBusy}
                                    onClick={() => handleSnooze(mins)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium transition-colors cursor-pointer"
                                >
                                    {mins === 60 ? '1 hour' : `${mins} min`}
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                {/* Monthly History List */}
                <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Habit History</h2>
                            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mt-1 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                    {history.completed_count} completed
                                </span>
                                {habit.schedule_type !== 'weekly_target' && (
                                    <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-medium">
                                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                        {history.missed_count} missed
                                    </span>
                                )}
                                {history.paused_count > 0 && (
                                    <span className="inline-flex items-center gap-1 font-medium">
                                        <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                        {history.paused_count} paused
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {!history.is_current_month && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const [y, m] = today.split('-').map(Number);
                                        goToMonth(y, m);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer"
                                >
                                    This Month
                                </button>
                            )}
                            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => goToMonth(history.prev_year, history.prev_month)}
                                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                    aria-label="Previous month"
                                >
                                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <span className="px-3 text-sm font-semibold text-slate-800 dark:text-slate-100 min-w-[130px] text-center">
                                    {history.month_label}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => goToMonth(history.next_year, history.next_month)}
                                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                    aria-label="Next month"
                                >
                                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Weekly Target Summaries */}
                    {history.weekly_summaries?.length > 0 && (
                        <div className="px-5 sm:px-6 py-4 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-100 dark:border-slate-800">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                                Weekly Target Progress
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                {history.weekly_summaries.map((week) => {
                                    const pct = Math.min(100, Math.round((week.completed / Math.max(1, week.target)) * 100));
                                    const weekStatus = week.goal_met
                                        ? 'goal_met'
                                        : week.is_paused
                                          ? 'paused'
                                          : week.is_current_week
                                            ? 'pending'
                                            : week.is_future
                                              ? 'upcoming'
                                              : 'missed';
                                    const weekStatusLabel = week.goal_met
                                        ? 'Goal met'
                                        : week.is_paused
                                          ? 'Paused'
                                          : week.is_current_week
                                            ? 'In progress'
                                            : week.is_future
                                              ? 'Upcoming'
                                              : 'Target missed';

                                    return (
                                        <div
                                            key={week.week_start}
                                            className={`p-3.5 rounded-xl border space-y-2 ${
                                                week.goal_met
                                                    ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/80'
                                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                                                    {week.week_label}
                                                </span>
                                                <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                                                    {week.completed}/{week.target}
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full ${
                                                        week.goal_met ? 'bg-emerald-500' : 'bg-indigo-500'
                                                    }`}
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                            <div>
                                                <StatusBadge status={weekStatus} label={weekStatusLabel} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {history.days.length === 0 ? (
                        <div className="px-6 py-12 text-center">
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                No recorded activity in {history.month_label}.
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                This habit starts on {habit.start_date_formatted}.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {history.days.map((day) => (
                                <li
                                    key={day.date}
                                    className={`px-5 sm:px-6 py-3.5 ${
                                        day.is_today ? 'bg-indigo-50/40 dark:bg-indigo-950/25' : ''
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div
                                                className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 border text-xs ${
                                                    day.status === 'completed'
                                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                                        : day.status === 'missed'
                                                          ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                                                          : day.is_today
                                                            ? 'bg-indigo-600 border-indigo-600 text-white'
                                                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                                }`}
                                            >
                                                <span className="text-[10px] uppercase leading-none opacity-80">
                                                    {day.weekday}
                                                </span>
                                                <span className="text-sm font-bold leading-tight tabular-nums">
                                                    {day.day_number}
                                                </span>
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                                                        {day.formatted_date}
                                                    </span>
                                                    {day.is_today && (
                                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                                                            Today
                                                        </span>
                                                    )}
                                                </div>
                                                {day.note && editingDateNote !== day.date && (
                                                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1.5 flex items-start gap-1.5 bg-slate-100/80 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-lg">
                                                        <MessageSquare
                                                            className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0"
                                                            aria-hidden="true"
                                                        />
                                                        <span>{day.note}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            {day.status === 'completed' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setNoteDraft(day.note ?? '');
                                                        setEditingDateNote(editingDateNote === day.date ? null : day.date);
                                                    }}
                                                    className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                                >
                                                    {day.note ? 'Edit note' : 'Add note'}
                                                </button>
                                            )}
                                            {renderDayStatus(day)}
                                        </div>
                                    </div>

                                    {editingDateNote === day.date && (
                                        <form
                                            onSubmit={(e) => handleSaveHistoryNote(e, day.date)}
                                            className="mt-3 sm:pl-13 flex flex-wrap items-center gap-2"
                                        >
                                            <label htmlFor={`history-note-${day.date}`} className="sr-only">
                                                Note for {day.formatted_date}
                                            </label>
                                            <input
                                                id={`history-note-${day.date}`}
                                                type="text"
                                                maxLength={280}
                                                autoFocus
                                                value={noteDraft}
                                                onChange={(e) => setNoteDraft(e.target.value)}
                                                placeholder="Add a short reflection note..."
                                                className="flex-1 min-w-[180px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                                            />
                                            <span className="text-[11px] text-slate-400 tabular-nums">
                                                {noteDraft.length}/280
                                            </span>
                                            <button
                                                type="submit"
                                                disabled={savingNote}
                                                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                                            >
                                                {savingNote ? 'Saving...' : 'Save'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setEditingDateNote(null)}
                                                className="px-2.5 py-1.5 rounded-xl text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                        </form>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            <HabitFormModal
                open={showEditModal}
                onClose={() => setShowEditModal(false)}
                habit={habit}
                defaultStartDate={today}
            />

            <ReminderFormModal
                open={showReminderModal}
                onClose={() => setShowReminderModal(false)}
                habit={habit}
            />

            <ConfirmDeleteModal
                open={showDeleteModal}
                habitName={habit.name}
                onCancel={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                processing={deleting}
            />
        </AppLayout>
    );
}
