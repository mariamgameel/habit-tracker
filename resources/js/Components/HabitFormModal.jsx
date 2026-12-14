import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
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
    const isEditing = Boolean(habit);

    const { data, setData, post, put, processing, errors, clearErrors, reset } = useForm({
        name: habit?.name ?? '',
        description: habit?.description ?? '',
        schedule_type: habit?.schedule_type ?? 'daily',
        schedule_days: habit?.schedule_days?.length ? habit.schedule_days : [1, 2, 3, 4, 5],
        start_date: habit?.start_date ?? defaultStartDate,
    });

    useEffect(() => {
        if (!open) return;

        clearErrors();
        setData({
            name: habit?.name ?? '',
            description: habit?.description ?? '',
            schedule_type: habit?.schedule_type ?? 'daily',
            schedule_days: habit?.schedule_days?.length ? habit.schedule_days : [1, 2, 3, 4, 5],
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
            className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="habit-modal-title"
                className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            >
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div>
                        <h2 id="habit-modal-title" className="text-lg font-semibold text-slate-900">
                            {isEditing ? 'Edit Habit' : 'Add a New Habit'}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {isEditing
                                ? 'Update the habit details or schedule.'
                                : 'Define a small, repeatable habit you want to build.'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Name */}
                    <div>
                        <label htmlFor="habit-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                            Habit name <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="habit-name"
                            type="text"
                            autoFocus
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="e.g. Read 10 pages, Go for a walk"
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                                errors.name
                                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                            }`}
                        />
                        {errors.name && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.name}</p>}
                    </div>

                    {/* Description */}
                    <div>
                        <label htmlFor="habit-description" className="block text-sm font-medium text-slate-700 mb-1.5">
                            Description <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <textarea
                            id="habit-description"
                            rows={2}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Add a short reminder or target..."
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-colors resize-none"
                        />
                        {errors.description && (
                            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.description}</p>
                        )}
                    </div>

                    {/* Schedule */}
                    <div>
                        <span className="block text-sm font-medium text-slate-700 mb-1.5">Schedule</span>
                        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setData('schedule_type', 'daily')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                    data.schedule_type === 'daily'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Every day
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('schedule_type', 'weekdays')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                    data.schedule_type === 'weekdays'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Specific days
                            </button>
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
                                                className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                                                    selected
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                                }`}
                                            >
                                                {day.short}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center gap-3 text-xs text-slate-500">
                                    <span>Quick select:</span>
                                    <button
                                        type="button"
                                        onClick={() => setData('schedule_days', [1, 2, 3, 4, 5])}
                                        className="text-indigo-600 hover:text-indigo-700 font-medium"
                                    >
                                        Weekdays
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('schedule_days', [6, 7])}
                                        className="text-indigo-600 hover:text-indigo-700 font-medium"
                                    >
                                        Weekends
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('schedule_days', [1, 3, 5])}
                                        className="text-indigo-600 hover:text-indigo-700 font-medium"
                                    >
                                        Mon / Wed / Fri
                                    </button>
                                </div>

                                {errors.schedule_days && (
                                    <p className="text-xs font-medium text-rose-600">{errors.schedule_days}</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Start date */}
                    <div>
                        <label htmlFor="habit-start-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                            Start date
                        </label>
                        <input
                            id="habit-start-date"
                            type="date"
                            value={data.start_date}
                            onChange={(e) => setData('start_date', e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-colors"
                        />
                        {errors.start_date && (
                            <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.start_date}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-xs transition-colors"
                        >
                            {processing ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Habit'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
