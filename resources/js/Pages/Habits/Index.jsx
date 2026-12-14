import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { BellRing, Check, ChevronDown, ChevronUp, Clock, Plus, Sparkles, Tag, X } from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import DailySummaryCard from '../../Components/DailySummaryCard';
import HabitFormModal from '../../Components/HabitFormModal';
import HabitRow from '../../Components/HabitRow';

export default function Index({
    habits,
    dailySummary,
    availableCategories = [],
    activeCategory = null,
    missedReminders = [],
    today,
}) {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(activeCategory ?? '');
    const [busyReminderId, setBusyReminderId] = useState(null);
    const [missedExpanded, setMissedExpanded] = useState(true);

    useEffect(() => {
        setSelectedCategory(activeCategory ?? '');
    }, [activeCategory]);

    useEffect(() => {
        const handleKeyDown = (event) => {
            const target = event.target;
            const isEditing = target instanceof HTMLElement && (
                target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
            );

            if (!isEditing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
                event.preventDefault();
                setShowCreateModal(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const filteredHabits = selectedCategory
        ? habits.filter((habit) => habit.category === selectedCategory)
        : habits;

    const scheduledTodayHabits = filteredHabits.filter((habit) => habit.scheduled_today && !habit.is_paused);
    const otherHabits = filteredHabits.filter((habit) => !habit.scheduled_today && !habit.is_paused);
    const pausedHabits = filteredHabits.filter((habit) => habit.is_paused);

    const handleCompleteMissed = (habitId) => {
        setBusyReminderId(habitId);
        router.post(
            `/habits/${habitId}/complete`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyReminderId(null),
            }
        );
    };

    const handleSnoozeMissed = (habitId, minutes = 30) => {
        setBusyReminderId(habitId);
        router.post(
            `/habits/${habitId}/reminder/snooze`,
            { minutes },
            {
                preserveScroll: true,
                onFinish: () => setBusyReminderId(null),
            }
        );
    };

    const handleDismissMissed = (habitId) => {
        setBusyReminderId(habitId);
        router.post(
            `/habits/${habitId}/reminder/dismiss-missed`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyReminderId(null),
            }
        );
    };

    const addButton = (
        <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors cursor-pointer"
        >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Habit</span>
        </button>
    );

    return (
        <AppLayout headerAction={addButton}>
            <Head title="Today" />

            {habits.length === 0 ? (
                <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-8 sm:p-10 text-center shadow-xs mt-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                        <Sparkles className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-5">No habits yet</h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mt-2 leading-relaxed">
                        Start small and build momentum. Create your first habit to track daily, weekday, or weekly
                        goals, build streaks, and review your progress over time.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer"
                    >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Add Your First Habit</span>
                    </button>
                </section>
            ) : (
                <div className="space-y-6">
                    <DailySummaryCard summary={dailySummary} />

                    {/* Unobtrusive Collapsible Missed Reminders Banner */}
                    {missedReminders.length > 0 && (
                        <section
                            aria-labelledby="missed-reminders-heading"
                            className="bg-amber-50/80 dark:bg-amber-950/35 rounded-2xl border border-amber-200/90 dark:border-amber-800/70 border-l-4 border-l-amber-500 px-4 py-3.5 space-y-3"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <BellRing
                                        className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <div className="min-w-0">
                                        <h2
                                            id="missed-reminders-heading"
                                            className="text-sm font-semibold text-amber-950 dark:text-amber-200"
                                        >
                                            {missedReminders.length} missed{' '}
                                            {missedReminders.length === 1 ? 'reminder' : 'reminders'} while the app was
                                            closed
                                        </h2>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMissedExpanded(!missedExpanded)}
                                    aria-expanded={missedExpanded}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/50 transition-colors cursor-pointer shrink-0"
                                >
                                    <span>{missedExpanded ? 'Hide' : 'Review'}</span>
                                    {missedExpanded ? (
                                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                </button>
                            </div>

                            {missedExpanded && (
                                <ul className="space-y-2">
                                    {missedReminders.map((item) => {
                                        const busy = busyReminderId === item.habit_id;
                                        return (
                                            <li
                                                key={item.habit_id}
                                                className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2.5 border border-amber-200/70 dark:border-amber-800/60"
                                            >
                                                <div className="min-w-0">
                                                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                        {item.habit_name}
                                                    </span>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                                                        Scheduled for {item.formatted_time}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                    {item.scheduled_today && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() => handleCompleteMissed(item.habit_id)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                                                        >
                                                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                                            <span>Done</span>
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => handleSnoozeMissed(item.habit_id, 30)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 disabled:opacity-60 cursor-pointer"
                                                    >
                                                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                                        <span>Snooze 30m</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() => handleDismissMissed(item.habit_id)}
                                                        aria-label={`Dismiss missed reminder for ${item.habit_name}`}
                                                        title="Dismiss for today"
                                                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                                    >
                                                        <X className="w-4 h-4" aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>
                    )}

                    {/* Category Filter Bar */}
                    {availableCategories.length > 0 && (
                        <div
                            role="region"
                            aria-label="Filter habits by category"
                            className="flex items-center gap-2 overflow-x-auto pb-1"
                        >
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Filter:</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setSelectedCategory('')}
                                aria-pressed={selectedCategory === ''}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                                    selectedCategory === ''
                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-2xs'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                All ({habits.length})
                            </button>
                            {availableCategories.map((cat) => {
                                const count = habits.filter((h) => h.category === cat).length;
                                const active = selectedCategory === cat;
                                return (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setSelectedCategory(active ? '' : cat)}
                                        aria-pressed={active}
                                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                                            active
                                                ? 'bg-indigo-600 text-white shadow-2xs'
                                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {cat} ({count})
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {filteredHabits.length === 0 ? (
                        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 text-center">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                No habits found in "{selectedCategory}".
                            </p>
                            <button
                                type="button"
                                onClick={() => setSelectedCategory('')}
                                className="mt-3 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 cursor-pointer"
                            >
                                Show all habits
                            </button>
                        </section>
                    ) : (
                        <>
                            {scheduledTodayHabits.length > 0 && (
                                <section aria-labelledby="today-habits-heading" className="space-y-3">
                                    <h2
                                        id="today-habits-heading"
                                        className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1"
                                    >
                                        Active Today ({scheduledTodayHabits.length})
                                    </h2>
                                    <div className="space-y-2.5">
                                        {scheduledTodayHabits.map((habit) => (
                                            <HabitRow key={habit.id} habit={habit} />
                                        ))}
                                    </div>
                                </section>
                            )}

                            {otherHabits.length > 0 && (
                                <section aria-labelledby="other-habits-heading" className="space-y-3">
                                    <h2
                                        id="other-habits-heading"
                                        className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1"
                                    >
                                        Not Scheduled Today ({otherHabits.length})
                                    </h2>
                                    <div className="space-y-2.5">
                                        {otherHabits.map((habit) => (
                                            <HabitRow key={habit.id} habit={habit} />
                                        ))}
                                    </div>
                                </section>
                            )}

                            {pausedHabits.length > 0 && (
                                <section aria-labelledby="paused-habits-heading" className="space-y-3">
                                    <h2
                                        id="paused-habits-heading"
                                        className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1"
                                    >
                                        Paused Habits ({pausedHabits.length})
                                    </h2>
                                    <div className="space-y-2.5">
                                        {pausedHabits.map((habit) => (
                                            <HabitRow key={habit.id} habit={habit} />
                                        ))}
                                    </div>
                                </section>
                            )}
                        </>
                    )}
                </div>
            )}

            <HabitFormModal
                open={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                defaultStartDate={today}
            />
        </AppLayout>
    );
}
