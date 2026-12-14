import { useEffect, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Database,
    Download,
    FileSpreadsheet,
    Monitor,
    Moon,
    Settings,
    Sun,
    Upload,
} from 'lucide-react';
import AppLayout from '../../Components/AppLayout';
import { applyTheme } from '../../utils/theme';

export default function Index({ preferences, stats, isBundled }) {
    const fileInputRef = useRef(null);
    const [confirmReplace, setConfirmReplace] = useState(false);

    const prefForm = useForm({
        theme: preferences.theme ?? 'system',
        week_starts_on: preferences.week_starts_on ?? 1,
        daily_goal_percent: preferences.daily_goal_percent ?? 80,
        open_at_login: Boolean(preferences.open_at_login),
    });

    useEffect(() => {
        prefForm.setData({
            theme: preferences.theme ?? 'system',
            week_starts_on: preferences.week_starts_on ?? 1,
            daily_goal_percent: preferences.daily_goal_percent ?? 80,
            open_at_login: Boolean(preferences.open_at_login),
        });
    }, [preferences.theme, preferences.week_starts_on, preferences.daily_goal_percent, preferences.open_at_login]);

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

    const importForm = useForm({
        backup_file: null,
        mode: 'merge',
    });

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
                importForm.reset('backup_file');
                setConfirmReplace(false);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
        });
    };

    const importErrors = Object.values(importForm.errors);

    return (
        <AppLayout>
            <Head title="Backup & Settings" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
                        <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        Backup &amp; Settings
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Export or restore your local data safely and customize how Habit Tracker looks and behaves.
                    </p>
                </div>

                {/* Data Backup & Portability */}
                <section
                    aria-labelledby="backup-heading"
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-5"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                <Database className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <div>
                                <h2 id="backup-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                                    Data Backup &amp; Export
                                </h2>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Your data is stored locally on this device ({stats.habits}{' '}
                                    {stats.habits === 1 ? 'habit' : 'habits'} &middot; {stats.completions}{' '}
                                    {stats.completions === 1 ? 'completion' : 'completions'} &middot; {stats.reminders}{' '}
                                    {stats.reminders === 1 ? 'reminder' : 'reminders'}).
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <a
                            href="/backup/export/json"
                            className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-colors"
                        >
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    Download Full JSON Backup
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Portable restore file with habits, schedules, pauses, history, notes, and reminders.
                                </p>
                            </div>
                            <Download className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
                        </a>

                        <a
                            href="/backup/export/csv"
                            className="flex items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors"
                        >
                            <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                    Export History as CSV
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Spreadsheet-friendly table of habits, completion dates, and notes for Excel or Sheets.
                                </p>
                            </div>
                            <FileSpreadsheet
                                className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0"
                                aria-hidden="true"
                            />
                        </a>
                    </div>

                    {/* Import / Restore Form */}
                    <form
                        onSubmit={handleImport}
                        className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4"
                    >
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <Upload className="w-4 h-4 text-slate-500" aria-hidden="true" />
                                Import or Restore from JSON Backup
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                All files are validated before any data changes. Imports run inside a database
                                transaction so partial failures never corrupt your database.
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="backup-file-input"
                                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                            >
                                Backup file (.json, max 5 MB)
                            </label>
                            <input
                                ref={fileInputRef}
                                id="backup-file-input"
                                type="file"
                                accept=".json,application/json"
                                onChange={(e) => importForm.setData('backup_file', e.target.files?.[0] ?? null)}
                                className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 dark:file:bg-indigo-950 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100 cursor-pointer"
                            />
                        </div>

                        <fieldset className="space-y-2">
                            <legend className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                Conflict &amp; Duplicate Handling
                            </legend>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <label
                                    className={`flex items-start gap-2.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                                        importForm.data.mode === 'merge'
                                            ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/40'
                                            : 'border-slate-200 dark:border-slate-700'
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
                                        }}
                                        className="mt-0.5"
                                    />
                                    <div>
                                        <span className="text-xs font-semibold text-slate-900 dark:text-white block">
                                            Merge safely (Recommended)
                                        </span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            Keeps current habits, merges matching names, skips duplicate completion
                                            dates, and preserves existing reminders.
                                        </span>
                                    </div>
                                </label>

                                <label
                                    className={`flex items-start gap-2.5 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                                        importForm.data.mode === 'replace'
                                            ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/30'
                                            : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="import-mode"
                                        value="replace"
                                        checked={importForm.data.mode === 'replace'}
                                        onChange={() => importForm.setData('mode', 'replace')}
                                        className="mt-0.5"
                                    />
                                    <div>
                                        <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
                                            Full restore (Replace all)
                                        </span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            Replaces all current habits, history, reminders, and preferences with the
                                            backup file.
                                        </span>
                                    </div>
                                </label>
                            </div>
                        </fieldset>

                        {importForm.data.mode === 'replace' && (
                            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-2">
                                <div className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>
                                        Full restore will permanently overwrite your existing habits and history.
                                        Download a JSON backup first if you want a safety copy.
                                    </span>
                                </div>
                                <label className="inline-flex items-center gap-2 text-xs font-medium text-rose-900 dark:text-rose-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={confirmReplace}
                                        onChange={(e) => setConfirmReplace(e.target.checked)}
                                    />
                                    I confirm I want to replace all current data with this backup.
                                </label>
                            </div>
                        )}

                        {importErrors.length > 0 && (
                            <div
                                role="alert"
                                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1"
                            >
                                {importErrors.slice(0, 4).map((msg, idx) => (
                                    <p key={idx}>{msg}</p>
                                ))}
                            </div>
                        )}

                        <div>
                            <button
                                type="submit"
                                disabled={
                                    importForm.processing ||
                                    !importForm.data.backup_file ||
                                    (importForm.data.mode === 'replace' && !confirmReplace)
                                }
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50 transition-colors cursor-pointer ${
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

                {/* User Preferences */}
                <section
                    aria-labelledby="preferences-heading"
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs"
                >
                    <h2 id="preferences-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                        Preferences
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Saved locally in SQLite and included in JSON backups.
                    </p>

                    <form onSubmit={handleSavePreferences} className="mt-5 space-y-5">
                        {/* Theme */}
                        <div>
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                Theme
                            </span>
                            <div className="grid grid-cols-3 gap-2 max-w-md">
                                {[
                                    { value: 'light', label: 'Light', icon: Sun },
                                    { value: 'dark', label: 'Dark', icon: Moon },
                                    { value: 'system', label: 'System', icon: Monitor },
                                ].map((opt) => {
                                    const Icon = opt.icon;
                                    const selected = prefForm.data.theme === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => handleSelectTheme(opt.value)}
                                            aria-pressed={selected}
                                            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                                selected
                                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                                            {opt.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Start of Week */}
                        <div>
                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                Start of week
                            </span>
                            <div className="grid grid-cols-2 gap-2 max-w-xs">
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
                                            className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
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
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                                Used for weekly-target schedules, weekly streaks, and the Insights heatmap.
                            </p>
                        </div>

                        {/* Daily Goal */}
                        <div className="max-w-md">
                            <div className="flex items-center justify-between mb-1.5">
                                <label
                                    htmlFor="daily-goal-range"
                                    className="text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Daily completion goal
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
                                className="w-full accent-indigo-600"
                            />
                        </div>

                        {/* Launch at Login */}
                        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                            <div>
                                <span className="text-sm font-medium text-slate-800 dark:text-slate-200 block">
                                    Launch at login
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    Starts Habit Tracker automatically when you sign in so desktop reminders stay
                                    active.
                                    {!isBundled && ' (Applies once packaged with php artisan native:build.)'}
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

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={prefForm.processing}
                                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
                            >
                                {prefForm.processing ? 'Saving...' : 'Save Preferences'}
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </AppLayout>
    );
}
