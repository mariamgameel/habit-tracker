import { useEffect } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';

const WEEKDAYS = [
    { value: 1, short: 'Mon', label: 'Monday' },
    { value: 2, short: 'Tue', label: 'Tuesday' },
    { value: 3, short: 'Wed', label: 'Wednesday' },
    { value: 4, short: 'Thu', label: 'Thursday' },
    { value: 5, short: 'Fri', label: 'Friday' },
    { value: 6, short: 'Sat', label: 'Saturday' },
    { value: 7, short: 'Sun', label: 'Sunday' },
];

export default function HabitFormModal({ open, onClose, habit = null, defaultStartDate }) {
    const { categories = [] } = usePage().props;
    const isEditing = Boolean(habit);

    const { data, setData, post, put, processing, errors, clearErrors, reset } = useForm({
        name: habit?.name ?? '',
        description: habit?.description ?? '',
        category: habit?.category ?? '',
        schedule_type: habit?.schedule_type ?? 'daily',
        schedule_days: habit?.schedule_days?.length ? habit.schedule_days : [1, 2, 3, 4, 5],
        weekly_target: habit?.weekly_target ?? 3,
        start_date: habit?.start_date ?? defaultStartDate,
    });

    useEffect(() => {
        if (!open) return;

        clearErrors();
        setData({
            name: habit?.name ?? '',
            description: habit?.description ?? '',
            category: habit?.category ?? '',
            schedule_type: habit?.schedule_type ?? 'daily',
            schedule_days: habit?.schedule_days?.length ? habit.schedule_days : [1, 2, 3, 4, 5],
            weekly_target: habit?.weekly_target ?? 3,
            start_date: habit?.start_date ?? defaultStartDate,
        });
    }, [open, habit, defaultStartDate]);

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    const toggleWeekday = (dayValue) => {
        const current = data.schedule_days ?? [];
        const updated = current.includes(dayValue)
            ? current.filter((d) => d !== dayValue)
            : [...current, dayValue].sort((a, b) => a - b);

        setData('schedule_days', updated);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        };

        if (isEditing) {
            put(`/habits/${habit.id}`, options);
        } else {
            post('/habits', options);
        }
    };

    return (
        <div
            className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[2px] overflow-y-auto"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="habit-modal-title"
                className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto"
            >
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                    <div>
                        <h2 id="habit-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
                            {isEditing ? 'Edit Habit' : 'Add a New Habit'}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {isEditing
                                ? 'Update the habit details, category, or schedule.'
                                : 'Define a small, repeatable habit you want to build.'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
                    {/* Name */}
                    <div>
                        <label
                            htmlFor="habit-name"
                            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                            Habit name <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="habit-name"
                            type="text"
                            autoFocus
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="e.g. Read 10 pages, Go for a walk"
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                                errors.name
                                    ? 'border-rose-300 dark:border-rose-700 focus:border-rose-500 focus:ring-rose-200'
                                    : 'border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-100 dark:focus:ring-indigo-900'
                            }`}
                        />
                        {errors.name && <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.name}</p>}
                    </div>

                    {/* Description */}
                    <div>
                        <label
                            htmlFor="habit-description"
                            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                            Description <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <textarea
                            id="habit-description"
                            rows={2}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Add a short reminder or target..."
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900 transition-colors resize-none"
                        />
                        {errors.description && (
                            <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.description}</p>
                        )}
                    </div>

                    {/* Category */}
                    <div>
                        <label
                            htmlFor="habit-category"
                            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                            Category <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => setData('category', '')}
                                aria-pressed={data.category === ''}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                    data.category === ''
                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                                        : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                None
                            </button>
                            {categories.map((cat) => {
                                const selected = data.category === cat;
                                return (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setData('category', cat)}
                                        aria-pressed={selected}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                            selected
                                                ? 'bg-indigo-600 text-white border-indigo-600'
                                                : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                );
                            })}
                        </div>
                        {errors.category && (
                            <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.category}</p>
                        )}
                    </div>

                    {/* Schedule */}
                    <div>
                        <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                            Schedule
                        </span>
                        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                            {[
                                { value: 'daily', label: 'Every day' },
                                { value: 'weekdays', label: 'Specific days' },
                                { value: 'weekly_target', label: 'Times / week' },
                            ].map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setData('schedule_type', opt.value)}
                                    aria-pressed={data.schedule_type === opt.value}
                                    className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                                        data.schedule_type === opt.value
                                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        {data.schedule_type === 'weekdays' && (
                            <div className="mt-3 space-y-2">
                                <div className="grid grid-cols-7 gap-1.5">
                                    {WEEKDAYS.map((day) => {
                                        const selected = (data.schedule_days ?? []).includes(day.value);
                                        return (
                                            <button
                                                key={day.value}
                                                type="button"
                                                title={day.label}
                                                onClick={() => toggleWeekday(day.value)}
                                                aria-pressed={selected}
                                                className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                                    selected
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                                        : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                {day.short}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                                    <span>Quick select:</span>
                                    <button
                                        type="button"
                                        onClick={() => setData('schedule_days', [1, 2, 3, 4, 5])}
                                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
                                    >
                                        Weekdays
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('schedule_days', [6, 7])}
                                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
                                    >
                                        Weekends
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('schedule_days', [1, 3, 5])}
                                        className="text-indigo-600 dark:text-indigo-400 hover:underline font-medium cursor-pointer"
                                    >
                                        Mon / Wed / Fri
                                    </button>
                                </div>

                                {errors.schedule_days && (
                                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                                        {errors.schedule_days}
                                    </p>
                                )}
                            </div>
                        )}

                        {data.schedule_type === 'weekly_target' && (
                            <div className="mt-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                                    Complete on any <strong className="text-slate-900 dark:text-white">{data.weekly_target}</strong>{' '}
                                    {Number(data.weekly_target) === 1 ? 'day' : 'days'} per week:
                                </span>
                                <div className="grid grid-cols-7 gap-1.5">
                                    {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                                        const selected = Number(data.weekly_target) === num;
                                        return (
                                            <button
                                                key={num}
                                                type="button"
                                                onClick={() => setData('weekly_target', num)}
                                                aria-pressed={selected}
                                                aria-label={`${num} times per week`}
                                                className={`py-2 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                                                    selected
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                {num}x
                                            </button>
                                        );
                                    })}
                                </div>
                                {errors.weekly_target && (
                                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                                        {errors.weekly_target}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Start date */}
                    <div>
                        <label
                            htmlFor="habit-start-date"
                            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                            Start date
                        </label>
                        <input
                            id="habit-start-date"
                            type="date"
                            value={data.start_date}
                            onChange={(e) => setData('start_date', e.target.value)}
                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900 transition-colors"
                        />
                        {errors.start_date && (
                            <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                                {errors.start_date}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
                        >
                            {processing ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Habit'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
