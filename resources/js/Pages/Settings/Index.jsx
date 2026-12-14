import { useEffect, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Bell,
    Calendar,
    CheckCircle2,
    Database,
    Download,
    FileJson,
    FileSpreadsheet,
    Laptop,
    Monitor,
    Moon,
    Palette,
    Settings,
    ShieldCheck,
    Sun,
    Target,
    Upload,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import { applyTheme } from '../../utils/theme';

export default function Index({ preferences, stats, isBundled }) {
    const { flash } = usePage().props;
    const fileInputRef = useRef(null);
    const [confirmReplace, setConfirmReplace] = useState(false);

    const prefForm = useForm({
        theme: preferences.theme ?? 'system',
        week_starts_on: preferences.week_starts_on ?? 1,
        daily_goal_percent: preferences.daily_goal_percent ?? 80,
        open_at_login: Boolean(preferences.open_at_login),
    });

    const importForm = useForm({
        backup_file: null,
        mode: 'merge',
        confirm_replace: false,
    });

    useEffect(() => {
        prefForm.setData({
            theme: preferences.theme ?? 'system',
            week_starts_on: preferences.week_starts_on ?? 1,
            daily_goal_percent: preferences.daily_goal_percent ?? 80,
            open_at_login: Boolean(preferences.open_at_login),
        });
    }, [preferences.theme, preferences.week_starts_on, preferences.daily_goal_percent, preferences.open_at_login]);

    const hasUnsavedPrefs =
        Number(prefForm.data.week_starts_on) !== Number(preferences.week_starts_on ?? 1) ||
        Number(prefForm.data.daily_goal_percent) !== Number(preferences.daily_goal_percent ?? 80) ||
        Boolean(prefForm.data.open_at_login) !== Boolean(preferences.open_at_login);

    const handleSelectTheme = (nextTheme) => {
        prefForm.setData('theme', nextTheme);
        applyTheme(nextTheme);

        router.put(
            '/settings',
            {
                theme: nextTheme,
                week_starts_on: prefForm.data.week_starts_on,
                daily_goal_percent: prefForm.data.daily_goal_percent,
                open_at_login: prefForm.data.open_at_login,
            },
            {
                preserveScroll: true,
                preserveState: true,
            }
        );
    };

    const handleSavePreferences = (event) => {
        event.preventDefault();
        prefForm.put('/settings', { preserveScroll: true });
    };

    const handleImport = (event) => {
        event.preventDefault();
        if (importForm.data.mode === 'replace' && !confirmReplace) return;

        importForm.post('/backup/import', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                importForm.reset('backup_file', 'confirm_replace');
                setConfirmReplace(false);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    };

    const importErrors = Object.values(importForm.errors);
    const selectedFile = importForm.data.backup_file;

    return (
        <AppLayout>
            <Head title="Settings & Backups" />

            <div className="space-y-6">
                {/* Page Header */}
                <header>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                        <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        <span>Settings &amp; Backups</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Customize appearance, schedule preferences, desktop behavior, and manage local data backups.
                    </p>
                </header>

                {/* Inline Status Feedback (in addition to toast) */}
                {flash?.success && (
                    <div
                        role="status"
                        className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200"
                    >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {/* Section 1: Appearance */}
                <section
                    aria-labelledby="appearance-heading"
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
                >
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <Palette className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div>
                            <h2 id="appearance-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                                Appearance
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Choose a theme for the desktop app. Changes apply immediately and save automatically.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {[
                            {
                                value: 'light',
                                label: 'Light',
                                desc: 'Bright surface with high-contrast text',
                                icon: Sun,
                            },
                            {
                                value: 'dark',
                                label: 'Dark',
                                desc: 'Low-glare dark surfaces for evening use',
                                icon: Moon,
                            },
                            {
                                value: 'system',
                                label: 'System',
                                desc: 'Automatically match your OS setting',
                                icon: Monitor,
                            },
                        ].map((opt) => {
                            const Icon = opt.icon;
                            const selected = prefForm.data.theme === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => handleSelectTheme(opt.value)}
                                    aria-pressed={selected}
                                    className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                                        selected
                                            ? 'bg-indigo-50/70 dark:bg-indigo-950/60 border-indigo-500 ring-1 ring-indigo-500'
                                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                                            <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                                            <span>{opt.label}</span>
                                        </span>
                                        {selected && (
                                            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                                                Active
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.desc}</p>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Sections 2 & 3: Schedule, Daily Goal, and Desktop Behavior */}
                <form onSubmit={handleSavePreferences} className="space-y-6">
                    {/* Section 2: Schedule & Goals */}
                    <section
                        aria-labelledby="schedule-goals-heading"
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
                    >
                        <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <Calendar className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div>
                                <h2
                                    id="schedule-goals-heading"
                                    className="text-base font-semibold text-slate-900 dark:text-white"
                                >
                                    Schedule &amp; Daily Goal
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Control how weeks are grouped and what daily completion percentage counts as meeting
                                    your goal.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                            {/* Start of Week */}
                            <fieldset className="space-y-2">
                                <legend className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                    Start of week
                                </legend>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { value: 1, label: 'Monday' },
                                        { value: 7, label: 'Sunday' },
                                    ].map((opt) => {
                                        const selected = Number(prefForm.data.week_starts_on) === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => prefForm.setData('week_starts_on', opt.value)}
                                                aria-pressed={selected}
                                                className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                                                    selected
                                                        ? 'bg-indigo-600 text-white border-indigo-600'
                                                        : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Applies to weekly-target schedules, weekly streaks, and the 12-week heatmap.
                                </p>
                            </fieldset>

                            {/* Daily Completion Goal */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor="daily-goal-range"
                                        className="text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                                    >
                                        <Target className="w-4 h-4 text-slate-400" aria-hidden="true" />
                                        <span>Daily completion goal</span>
                                    </label>
                                    <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                                        {prefForm.data.daily_goal_percent}%
                                    </span>
                                </div>
                                <input
                                    id="daily-goal-range"
                                    type="range"
                                    min={10}
                                    max={100}
                                    step={10}
                                    value={prefForm.data.daily_goal_percent}
                                    onChange={(e) => prefForm.setData('daily_goal_percent', Number(e.target.value))}
                                    className="w-full accent-indigo-600 cursor-pointer"
                                />
                                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <span>Shown as a target guide on Dashboard &amp; Insights.</span>
                                    <div className="inline-flex items-center gap-1 shrink-0">
                                        {[60, 80, 100].map((preset) => (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() => prefForm.setData('daily_goal_percent', preset)}
                                                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                                                    Number(prefForm.data.daily_goal_percent) === preset
                                                        ? 'bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300'
                                                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                                }`}
                                            >
                                                {preset}%
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Section 3: Desktop Behavior */}
                    <section
                        aria-labelledby="desktop-behavior-heading"
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
                    >
                        <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                                <Laptop className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div>
                                <h2
                                    id="desktop-behavior-heading"
                                    className="text-base font-semibold text-slate-900 dark:text-white"
                                >
                                    Desktop Behavior
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Configure startup behavior and understand how local reminders run on your desktop.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                            <div>
                                <span className="text-sm font-medium text-slate-900 dark:text-white block">
                                    Launch at login
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                                    Automatically opens Habit Tracker when you sign in to your computer so scheduled
                                    reminders stay active.
                                    {!isBundled && ' Takes effect once packaged with php artisan native:build.'}
                                </span>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={prefForm.data.open_at_login}
                                aria-label="Launch at login"
                                onClick={() => prefForm.setData('open_at_login', !prefForm.data.open_at_login)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                                    prefForm.data.open_at_login ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'
                                }`}
                            >
                                <span
                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                                        prefForm.data.open_at_login ? 'translate-x-5' : 'translate-x-0'
                                    }`}
                                />
                            </button>
                        </div>

                        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                            <Bell className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                            <span>
                                Reminder notifications run locally while the app is open (including minimized). Any
                                reminders missed while the app was closed appear in the dashboard banner next time you
                                open Habit Tracker.
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {hasUnsavedPrefs
                                    ? 'You have unsaved preference changes.'
                                    : 'All preferences are saved locally.'}
                            </span>
                            <button
                                type="submit"
                                disabled={prefForm.processing}
                                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
                            >
                                {prefForm.processing ? 'Saving...' : 'Save Preferences'}
                            </button>
                        </div>
                    </section>
                </form>

                {/* Section 4: Data Backup & Export */}
                <section
                    aria-labelledby="backup-export-heading"
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                <Database className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div>
                                <h2
                                    id="backup-export-heading"
                                    className="text-base font-semibold text-slate-900 dark:text-white"
                                >
                                    Data Backup &amp; Export
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Create portable backups of your local SQLite data without touching database files.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap text-xs">
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold tabular-nums">
                                {stats.habits} {stats.habits === 1 ? 'habit' : 'habits'}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold tabular-nums">
                                {stats.completions} {stats.completions === 1 ? 'completion' : 'completions'}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold tabular-nums">
                                {stats.reminders} {stats.reminders === 1 ? 'reminder' : 'reminders'}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <a
                            href="/backup/export/json"
                            download
                            className="group flex items-start justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-all"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <FileJson className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
                                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                        Download JSON Backup
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                    Full restore file containing habits, schedules, pauses, completions, notes,
                                    reminders, and preferences.
                                </p>
                            </div>
                            <Download
                                className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5 transition-colors"
                                aria-hidden="true"
                            />
                        </a>

                        <a
                            href="/backup/export/csv"
                            download
                            className="group flex items-start justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-all"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <FileSpreadsheet
                                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                        Export History as CSV
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                    Spreadsheet-friendly table of habits, completion dates, and notes for Excel or
                                    Google Sheets.
                                </p>
                            </div>
                            <Download
                                className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 shrink-0 mt-0.5 transition-colors"
                                aria-hidden="true"
                            />
                        </a>
                    </div>
                </section>

                {/* Section 5: Import & Restore Backup */}
                <section
                    aria-labelledby="backup-import-heading"
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5"
                >
                    <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                            <Upload className="w-4 h-4" aria-hidden="true" />
                        </div>
                        <div>
                            <h2 id="backup-import-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                                Import or Restore Backup
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Backup files are validated before any changes are written and run inside a single
                                database transaction.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleImport} className="space-y-4">
                        {/* File Picker */}
                        <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/50 space-y-2">
                            <label
                                htmlFor="backup-file-input"
                                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                            >
                                Select JSON backup file (max 5 MB)
                            </label>
                            <input
                                ref={fileInputRef}
                                id="backup-file-input"
                                type="file"
                                accept=".json,application/json"
                                onChange={(e) => importForm.setData('backup_file', e.target.files?.[0] ?? null)}
                                className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
                            />
                            {selectedFile && (
                                <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                                    Selected: {selectedFile.name} ({Math.max(1, Math.round(selectedFile.size / 1024))}{' '}
                                    KB)
                                </p>
                            )}
                        </div>

                        {/* Distinct Import Mode Cards */}
                        <fieldset className="space-y-2">
                            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Choose how to handle existing records
                            </legend>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <label
                                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                                        importForm.data.mode === 'merge'
                                            ? 'border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40'
                                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="import-mode"
                                        value="merge"
                                        checked={importForm.data.mode === 'merge'}
                                        onChange={() => {
                                            importForm.setData('mode', 'merge');
                                            setConfirmReplace(false);
                                            importForm.setData('confirm_replace', false);
                                        }}
                                        className="mt-1"
                                    />
                                    <div className="min-w-0">
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                                            <ShieldCheck
                                                className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span>Merge safely (Recommended)</span>
                                        </span>
                                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                                            Adds new habits and completions, skips duplicate dates, and keeps your
                                            existing habits and reminders untouched.
                                        </p>
                                    </div>
                                </label>

                                <label
                                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                                        importForm.data.mode === 'replace'
                                            ? 'border-rose-500 ring-1 ring-rose-500 bg-rose-50/50 dark:bg-rose-950/35'
                                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="import-mode"
                                        value="replace"
                                        checked={importForm.data.mode === 'replace'}
                                        onChange={() => importForm.setData('mode', 'replace')}
                                        className="mt-1"
                                    />
                                    <div className="min-w-0">
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                                            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                            <span>Full restore (Replace all data)</span>
                                        </span>
                                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                                            Permanently removes all current habits, history, and reminders, then
                                            restores everything from the backup file.
                                        </p>
                                    </div>
                                </label>
                            </div>
                        </fieldset>

                        {importForm.data.mode === 'replace' && (
                            <div
                                role="alert"
                                className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800 space-y-2.5"
                            >
                                <div className="flex items-start gap-2 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                                    <span>
                                        <strong>Destructive action:</strong> Full restore will overwrite all existing
                                        habits, completion history, reminders, and preferences. Download a JSON backup
                                        first if you want a safety copy.
                                    </span>
                                </div>
                                <label className="inline-flex items-center gap-2 text-xs font-semibold text-rose-900 dark:text-rose-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={confirmReplace}
                                        onChange={(e) => {
                                            setConfirmReplace(e.target.checked);
                                            importForm.setData('confirm_replace', e.target.checked);
                                        }}
                                    />
                                    <span>I confirm I want to replace all current data with this backup file.</span>
                                </label>
                            </div>
                        )}

                        {importErrors.length > 0 && (
                            <div
                                role="alert"
                                className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-1"
                            >
                                <p className="font-semibold">Backup validation failed — no changes were made:</p>
                                {importErrors.slice(0, 5).map((msg, idx) => (
                                    <p key={idx}>&bull; {msg}</p>
                                ))}
                            </div>
                        )}

                        <div className="pt-1">
                            <button
                                type="submit"
                                disabled={
                                    importForm.processing ||
                                    !importForm.data.backup_file ||
                                    (importForm.data.mode === 'replace' && !confirmReplace)
                                }
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-colors cursor-pointer ${
                                    importForm.data.mode === 'replace'
                                        ? 'bg-rose-600 hover:bg-rose-700'
                                        : 'bg-indigo-600 hover:bg-indigo-700'
                                }`}
                            >
                                <Upload className="w-4 h-4" aria-hidden="true" />
                                <span>
                                    {importForm.processing
                                        ? 'Importing...'
                                        : importForm.data.mode === 'replace'
                                          ? 'Restore & Replace All Data'
                                          : 'Import & Merge Backup'}
                                </span>
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </AppLayout>
    );
}
