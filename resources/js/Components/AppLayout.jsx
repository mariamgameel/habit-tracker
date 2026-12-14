import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, BarChart3, CheckCircle2, Flame, Home, Moon, Settings, Sun, X } from 'lucide-react';
import { applyTheme } from '../utils/theme';

export default function AppLayout({ children, headerAction = null, backHref = null, backLabel = 'All Habits' }) {
    const page = usePage();
    const { flash, preferences } = page.props;
    const currentUrl = page.url || '/';
    const [toast, setToast] = useState(null);
    const [isDark, setIsDark] = useState(false);

    // Apply user theme preference (light, dark, or system).
    useEffect(() => {
        const theme = preferences?.theme ?? 'system';
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const sync = () => {
            setIsDark(applyTheme(theme));
        };

        sync();

        if (theme === 'system') {
            mediaQuery.addEventListener('change', sync);
            return () => mediaQuery.removeEventListener('change', sync);
        }
    }, [preferences?.theme]);

    const handleQuickThemeToggle = () => {
        const nextTheme = isDark ? 'light' : 'dark';
        setIsDark(applyTheme(nextTheme));

        router.put(
            '/settings',
            {
                theme: nextTheme,
                week_starts_on: preferences?.week_starts_on ?? 1,
                daily_goal_percent: preferences?.daily_goal_percent ?? 80,
                open_at_login: Boolean(preferences?.open_at_login),
            },
            {
                preserveScroll: true,
                preserveState: true,
            }
        );
    };

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success });
        } else if (flash?.error) {
            setToast({ type: 'error', message: flash.error });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(timer);
    }, [toast]);

    const navItems = [
        {
            href: '/',
            label: 'Today',
            icon: Home,
            active: currentUrl === '/' || currentUrl.startsWith('/?') || currentUrl.startsWith('/habits'),
        },
        {
            href: '/insights',
            label: 'Insights',
            icon: BarChart3,
            active: currentUrl.startsWith('/insights'),
        },
        {
            href: '/settings',
            label: 'Backup & Settings',
            icon: Settings,
            active: currentUrl.startsWith('/settings'),
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-indigo-600 focus:text-white focus:text-sm focus:font-semibold"
            >
                Skip to main content
            </a>

            <header className="sticky top-0 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200/80 dark:border-slate-800">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        {backHref ? (
                            <Link
                                href={backHref}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <span aria-hidden="true">&larr;</span>
                                <span>{backLabel}</span>
                            </Link>
                        ) : (
                            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/20 group-hover:bg-indigo-700 transition-colors">
                                    <Flame className="w-5 h-5" aria-hidden="true" />
                                </div>
                                <div className="hidden sm:block">
                                    <span className="font-semibold text-base tracking-tight text-slate-900 dark:text-white block leading-tight">
                                        Habit Tracker
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400 block leading-tight">
                                        Daily consistency
                                    </span>
                                </div>
                            </Link>
                        )}
                    </div>

                    <nav aria-label="Main navigation" className="flex items-center gap-1">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={item.active ? 'page' : undefined}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                                        item.active
                                            ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                >
                                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span className="hidden md:inline">{item.label}</span>
                                    <span className="sr-only md:hidden">{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={handleQuickThemeToggle}
                            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        </button>
                        {headerAction}
                    </div>
                </div>
            </header>

            <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-7">
                {children}
            </main>

            <div aria-live="polite" aria-atomic="true" className="fixed bottom-5 right-5 z-50 max-w-sm">
                {toast && (
                    <div
                        role="status"
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                            toast.type === 'error'
                                ? 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border-rose-200 dark:border-rose-800'
                                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
                        }`}
                    >
                        {toast.type === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" aria-hidden="true" />
                        )}
                        <span>{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            className="ml-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
                            aria-label="Dismiss notification"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
