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
    Pencil,
    RotateCcw,
    Send,
    Trash2,
    Trophy,
    XCircle,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import ConfirmDeleteModal from '../../Components/ConfirmDeleteModal';
import HabitFormModal from '../../Components/HabitFormModal';
import ReminderFormModal from '../../Components/ReminderFormModal';

export default function Show({ habit, history, today }) {
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showReminderModal, setShowReminderModal] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [toggling, setToggling] = useState(false);
    const [reminderBusy, setReminderBusy] = useState(false);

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

    const headerActions = (
        <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={() => setShowEditModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
            >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
            </button>
            <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition-colors cursor-pointer"
            >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
            </button>
        </div>
    );

    const renderDayStatus = (day) => {
        switch (day.status) {
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed
                    </span>
                );
            case 'missed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/80">
                        <XCircle className="w-3.5 h-3.5" />
                        Missed
                    </span>
                );
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
                        <Clock className="w-3.5 h-3.5" />
                        Not completed yet
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                        Upcoming
                    </span>
                );
        }
    };

    return (
        <AppLayout backHref="/" backLabel="All Habits" headerAction={headerActions}>
            <Head title={habit.name} />

            <div className="space-y-6">
                {/* Habit Summary Header */}
                <section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{habit.name}</h1>
                            {habit.description && (
                                <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">{habit.description}</p>
                            )}
                            <div className="flex items-center gap-3 pt-1 text-xs text-slate-500 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                    {habit.schedule_label}
                                </span>
                                <span>Started {habit.start_date_formatted}</span>
                            </div>
                        </div>

                        {habit.scheduled_today && (
                            <button
                                type="button"
                                onClick={handleToggleToday}
                                disabled={toggling}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                                    habit.completed_today
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                                }`}
                            >
                                {habit.completed_today ? (
                                    <>
                                        <RotateCcw className="w-4 h-4" />
                                        <span>Completed Today (Undo)</span>
                                    </>
                                ) : (
                                    <>
                                        <Check className="w-4 h-4" />
                                        <span>Mark Complete Today</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100">
                        <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-100">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-orange-700">
                                <Flame className="w-3.5 h-3.5" />
                                Current Streak
                            </div>
                            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                                {habit.current_streak}
                                <span className="text-xs font-medium text-slate-500 ml-1">
                                    {habit.current_streak === 1 ? 'day' : 'days'}
                                </span>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                                <Trophy className="w-3.5 h-3.5" />
                                Longest Streak
                            </div>
                            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                                {habit.longest_streak}
                                <span className="text-xs font-medium text-slate-500 ml-1">
                                    {habit.longest_streak === 1 ? 'day' : 'days'}
                                </span>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Total Completed
                            </div>
                            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                                {habit.total_completions}
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                            <div className="text-xs font-medium text-slate-600">Month Rate</div>
                            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                                {history.completion_rate !== null ? `${history.completion_rate}%` : '—'}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Desktop Reminder Card */}
                <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                    habit.reminder?.enabled
                                        ? 'bg-indigo-50 text-indigo-600'
                                        : 'bg-slate-100 text-slate-400'
                                }`}
                            >
                                {habit.reminder?.enabled ? (
                                    <Bell className="w-5 h-5" />
                                ) : (
                                    <BellOff className="w-5 h-5" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-base font-semibold text-slate-900">Desktop Reminder</h2>
                                    {habit.reminder && (
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                                habit.reminder.enabled
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                                    : 'bg-slate-100 text-slate-500'
                                            }`}
                                        >
                                            {habit.reminder.enabled ? 'On' : 'Paused'}
                                        </span>
                                    )}
                                </div>
                                {habit.reminder ? (
                                    <>
                                        <p className="text-sm text-slate-700 font-medium mt-0.5">
                                            {habit.reminder.formatted_time} &middot; {habit.reminder.repeat_label}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Sends a desktop notification if this habit isn&apos;t completed yet that day.
                                        </p>
                                    </>
                                ) : (
                                    <p className="text-sm text-slate-500 mt-0.5">
                                        Get a friendly desktop notification at your preferred time on chosen days.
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
                                        habit.reminder.enabled ? 'bg-indigo-600' : 'bg-slate-300'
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
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-60 transition-colors cursor-pointer"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Test</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowReminderModal(true)}
                                    disabled={reminderBusy}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleRemoveReminder}
                                    disabled={reminderBusy}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Remove</span>
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setShowReminderModal(true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-colors cursor-pointer"
                            >
                                <Bell className="w-4 h-4" />
                                <span>Set Reminder</span>
                            </button>
                        )}
                    </div>
                </section>

                {/* Monthly History List */}
                <section className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">Habit History</h2>
                            <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                                <span className="text-emerald-700 font-medium">
                                    {history.completed_count} completed
                                </span>
                                <span>&middot;</span>
                                <span className="text-rose-700 font-medium">{history.missed_count} missed</span>
                                {history.upcoming_count > 0 && (
                                    <>
                                        <span>&middot;</span>
                                        <span>{history.upcoming_count} upcoming</span>
                                    </>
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
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                >
                                    This Month
                                </button>
                            )}
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                                <button
                                    type="button"
                                    onClick={() => goToMonth(history.prev_year, history.prev_month)}
                                    className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                                    aria-label="Previous month"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="px-3 text-sm font-semibold text-slate-800 min-w-[130px] text-center">
                                    {history.month_label}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => goToMonth(history.next_year, history.next_month)}
                                    className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer"
                                    aria-label="Next month"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {history.days.length === 0 ? (
                        <div className="px-6 py-12 text-center">
                            <p className="text-sm font-medium text-slate-600">
                                No scheduled days in {history.month_label}.
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                                This habit starts on {habit.start_date_formatted}.
                            </p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {history.days.map((day) => (
                                <li
                                    key={day.date}
                                    className={`px-6 py-3.5 flex items-center justify-between gap-4 ${
                                        day.is_today ? 'bg-indigo-50/40' : ''
                                    }`}
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div
                                            className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 border text-xs ${
                                                day.status === 'completed'
                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                                    : day.status === 'missed'
                                                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                                                      : day.is_today
                                                        ? 'bg-indigo-600 border-indigo-600 text-white'
                                                        : 'bg-slate-50 border-slate-200 text-slate-500'
                                            }`}
                                        >
                                            <span className="text-[10px] uppercase leading-none opacity-80">
                                                {day.weekday}
                                            </span>
                                            <span className="text-sm font-bold leading-tight tabular-nums">
                                                {day.day_number}
                                            </span>
                                        </div>

                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium text-slate-900">
                                                    {day.formatted_date}
                                                </span>
                                                {day.is_today && (
                                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-indigo-100 text-indigo-700">
                                                        Today
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="shrink-0">{renderDayStatus(day)}</div>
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
