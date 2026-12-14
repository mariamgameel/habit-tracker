import { useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import { Plus, Sparkles } from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import DailySummaryCard from '../../Components/DailySummaryCard';
import HabitFormModal from '../../Components/HabitFormModal';
import HabitRow from '../../Components/HabitRow';

export default function Index({ habits, dailySummary, today }) {
    const [showCreateModal, setShowCreateModal] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
                event.preventDefault();
                setShowCreateModal(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const scheduledTodayHabits = habits.filter((habit) => habit.scheduled_today);
    const otherHabits = habits.filter((habit) => !habit.scheduled_today);

    const addButton = (
        <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors cursor-pointer"
        >
            <Plus className="w-4 h-4" />
            <span>Add Habit</span>
        </button>
    );

    return (
        <AppLayout headerAction={addButton}>
            <Head title="Today" />

            {habits.length === 0 ? (
                <section className="bg-white rounded-3xl border border-slate-200/90 p-10 text-center shadow-xs mt-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                        <Sparkles className="w-7 h-7" />
                    </div>
                    <h1 className="text-xl font-semibold text-slate-900 mt-5">No habits yet</h1>
                    <p className="text-sm text-slate-500 max-w-md mx-auto mt-2 leading-relaxed">
                        Start small and build momentum. Create your first habit to track daily completions, build
                        streaks, and review your progress over time.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Add Your First Habit</span>
                    </button>
                </section>
            ) : (
                <div className="space-y-7">
                    <DailySummaryCard summary={dailySummary} />

                    {scheduledTodayHabits.length > 0 && (
                        <section aria-labelledby="today-habits-heading" className="space-y-3">
                            <div className="flex items-center justify-between px-1">
                                <h2
                                    id="today-habits-heading"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                                >
                                    Scheduled Today ({scheduledTodayHabits.length})
                                </h2>
                            </div>
                            <div className="space-y-2.5">
                                {scheduledTodayHabits.map((habit) => (
                                    <HabitRow key={habit.id} habit={habit} />
                                ))}
                            </div>
                        </section>
                    )}

                    {otherHabits.length > 0 && (
                        <section aria-labelledby="other-habits-heading" className="space-y-3">
                            <div className="flex items-center justify-between px-1">
                                <h2
                                    id="other-habits-heading"
                                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                                >
                                    Not Scheduled Today ({otherHabits.length})
                                </h2>
                            </div>
                            <div className="space-y-2.5">
                                {otherHabits.map((habit) => (
                                    <HabitRow key={habit.id} habit={habit} />
                                ))}
                            </div>
                        </section>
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
