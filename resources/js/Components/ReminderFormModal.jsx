import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Bell, X } from 'lucide-react';

const WEEKDAYS = [
    { value: 1, short: 'Mon', label: 'Monday' },
    { value: 2, short: 'Tue', label: 'Tuesday' },
    { value: 3, short: 'Wed', label: 'Wednesday' },
    { value: 4, short: 'Thu', label: 'Thursday' },
    { value: 5, short: 'Fri', label: 'Friday' },
    { value: 6, short: 'Sat', label: 'Saturday' },
    { value: 7, short: 'Sun', label: 'Sunday' },
];

function getLocalTimezone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
        return 'UTC';
    }
}

function buildPreviewPrompt(habitName) {
    const clean = (habitName || '').trim().replace(/[.!?]+$/, '');
    if (!clean) return 'Time to complete your habit.';

    const first = clean.charAt(0);
    const second = clean.charAt(1);
    const formatted =
        !second || second.toLowerCase() === second
            ? first.toLowerCase() + clean.slice(1)
            : clean;

    return `Time to ${formatted}.`;
}

export default function ReminderFormModal({ open, onClose, habit }) {
    const reminder = habit?.reminder ?? null;
    const isEditing = Boolean(reminder);

    const defaultRepeatType = reminder?.repeat_type ?? habit?.schedule_type ?? 'daily';
    const defaultRepeatDays = reminder?.repeat_days?.length
        ? reminder.repeat_days
        : habit?.schedule_days?.length
          ? habit.schedule_days
          : [1, 2, 3, 4, 5];

    const { data, setData, put, processing, errors, clearErrors } = useForm({
        reminder_time: reminder?.reminder_time ?? '09:00',
        repeat_type: defaultRepeatType,
        repeat_days: defaultRepeatDays,
        enabled: reminder ? reminder.enabled : true,
        timezone: getLocalTimezone(),
    });

    useEffect(() => {
        if (!open) return;

        clearErrors();
        setData({
            reminder_time: reminder?.reminder_time ?? '09:00',
            repeat_type: reminder?.repeat_type ?? habit?.schedule_type ?? 'daily',
            repeat_days: reminder?.repeat_days?.length
                ? reminder.repeat_days
                : habit?.schedule_days?.length
                  ? habit.schedule_days
                  : [1, 2, 3, 4, 5],
            enabled: reminder ? reminder.enabled : true,
            timezone: getLocalTimezone(),
        });
    }, [open, habit]);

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
        const current = data.repeat_days ?? [];
        const updated = current.includes(dayValue)
            ? current.filter((d) => d !== dayValue)
            : [...current, dayValue].sort((a, b) => a - b);

        setData('repeat_days', updated);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        put(`/habits/${habit.id}/reminder`, {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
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
                aria-labelledby="reminder-modal-title"
                className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
            >
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <div>
                        <h2 id="reminder-modal-title" className="text-lg font-semibold text-slate-900">
                            {isEditing ? 'Edit Desktop Reminder' : 'Set Desktop Reminder'}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Receive a desktop notification if "{habit.name}" isn&apos;t completed yet.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="Close reminder modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Reminder Time */}
                    <div>
                        <label htmlFor="reminder-time" className="block text-sm font-medium text-slate-700 mb-1.5">
                            Reminder time <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="reminder-time"
                            type="time"
                            value={data.reminder_time}
                            onChange={(e) => setData('reminder_time', e.target.value)}
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 transition-colors ${
                                errors.reminder_time
                                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                            }`}
                        />
                        <p className="mt-1 text-xs text-slate-400">Using local timezone: {data.timezone}</p>
                        {errors.reminder_time && (
                            <p className="mt-1 text-xs font-medium text-rose-600">{errors.reminder_time}</p>
                        )}
                    </div>

                    {/* Repeat Days */}
                    <div>
                        <span className="block text-sm font-medium text-slate-700 mb-1.5">Repeat on</span>
                        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setData('repeat_type', 'daily')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                    data.repeat_type === 'daily'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Every day
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('repeat_type', 'weekdays')}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                    data.repeat_type === 'weekdays'
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Specific days
                            </button>
                        </div>

                        {data.repeat_type === 'weekdays' && (
                            <div className="mt-3 space-y-2">
                                <div className="grid grid-cols-7 gap-1.5">
                                    {WEEKDAYS.map((day) => {
                                        const selected = (data.repeat_days ?? []).includes(day.value);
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
                                        onClick={() => setData('repeat_days', [1, 2, 3, 4, 5])}
                                        className="text-indigo-600 hover:text-indigo-700 font-medium"
                                    >
                                        Weekdays
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('repeat_days', [6, 7])}
                                        className="text-indigo-600 hover:text-indigo-700 font-medium"
                                    >
                                        Weekends
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('repeat_days', [1, 3, 5])}
                                        className="text-indigo-600 hover:text-indigo-700 font-medium"
                                    >
                                        Mon / Wed / Fri
                                    </button>
                                </div>

                                {errors.repeat_days && (
                                    <p className="text-xs font-medium text-rose-600">{errors.repeat_days}</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Enabled Toggle */}
                    <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div>
                            <span className="text-sm font-medium text-slate-800 block">Reminder enabled</span>
                            <span className="text-xs text-slate-500">
                                You can turn this off anytime without losing your schedule.
                            </span>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={data.enabled}
                            onClick={() => setData('enabled', !data.enabled)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                                data.enabled ? 'bg-indigo-600' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                                    data.enabled ? 'translate-x-5' : 'translate-x-0'
                                }`}
                            />
                        </button>
                    </div>

                    {/* Notification Preview */}
                    <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <Bell className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                                Notification Preview
                            </p>
                            <p className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{habit.name}</p>
                            <p className="text-xs text-slate-600">{buildPreviewPrompt(habit.name)}</p>
                        </div>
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
                            {processing ? 'Saving...' : isEditing ? 'Save Reminder' : 'Set Reminder'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
