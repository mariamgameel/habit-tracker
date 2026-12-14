import { CalendarClock, CheckCircle2, CircleDashed, Clock, PauseCircle, Sparkles, XCircle } from 'lucide-react';

const STATUS_STYLES = {
    completed: {
        icon: CheckCircle2,
        label: 'Completed',
        classes:
            'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80',
    },
    missed: {
        icon: XCircle,
        label: 'Missed',
        classes:
            'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/80',
    },
    pending: {
        icon: CircleDashed,
        label: 'Not completed',
        classes:
            'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/80',
    },
    paused: {
        icon: PauseCircle,
        label: 'Paused',
        classes:
            'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700',
    },
    rest: {
        icon: Clock,
        label: 'Rest day',
        classes:
            'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-700',
    },
    upcoming: {
        icon: CalendarClock,
        label: 'Upcoming',
        classes:
            'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-700',
    },
    goal_met: {
        icon: Sparkles,
        label: 'Goal met',
        classes:
            'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80',
    },
};

export default function StatusBadge({ status, label = null, size = 'sm' }) {
    const config = STATUS_STYLES[status] ?? STATUS_STYLES.upcoming;
    const Icon = config.icon;
    const text = label ?? config.label;
    const sizeClasses = size === 'md' ? 'px-2.5 py-1 text-xs gap-1.5' : 'px-2 py-0.5 text-[11px] gap-1';

    return (
        <span
            className={`inline-flex items-center font-semibold rounded-full border whitespace-nowrap ${sizeClasses} ${config.classes}`}
        >
            <Icon className={size === 'md' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} aria-hidden="true" />
            <span>{text}</span>
        </span>
    );
}
