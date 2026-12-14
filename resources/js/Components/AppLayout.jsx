import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, ArrowLeft, BarChart3, CheckCircle2, Flame, Home, Moon, Settings, Sun, X } from 'lucide-react';
import { applyTheme } from '../utils/theme';

export default function AppLayout({ children, headerAction = null, backHref = null, backLabel = 'All Habits' }) {
    const page = usePage();
    const { flash, preferences } = page.props;
    const currentUrl = page.url || '/';
    const [toast, setToast] = useState(null);
    const [isDark, setIsDark] = useState(false);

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

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success });
        } else if (flash?.error) {
            setToast({ type: 'error', message: flash.error });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 4200);
        return () => clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        const handleNavigationShortcut = (event) => {
            if (!(event.ctrlKey || event.metaKey) || event.altKey) return;

            const target = event.target;
            const isEditing = target instanceof HTMLElement && (
                target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
            );
            if (isEditing) return;

            const key = event.key.toLowerCase();
            const destination = key === '1' ? '/' : key === '2' ? '/insights' : key === ',' ? '/settings' : null;
            if (!destination) return;

            event.preventDefault();
            router.visit(destination);
        };

        window.addEventListener('keydown', handleNavigationShortcut);
        return () => window.removeEventListener('keydown', handleNavigationShortcut);
    }, []);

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
            label: 'Settings',
            icon: Settings,
            active: currentUrl.startsWith('/settings'),
        },
    ];

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-indigo-600 focus:text-white focus:text-sm focus:font-semibold shadow-lg"
            >
                Skip to main content
            </a>

            <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                        {backHref ? (
                            <Link
                                href={backHref}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="truncate">{backLabel}</span>
                            </Link>
                        ) : (
                            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/20 group-hover:bg-indigo-700 transition-colors">
                                    <Flame className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                                </div>
                                <div className="hidden lg:block">
                                    <span className="font-semibold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white block leading-tight">
                                        Habit Tracker
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                                        Local-first consistency
                                    </span>
                                </div>
                            </Link>
                        )}
                    </div>

                    <nav
                        aria-label="Main navigation"
                        className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70"
                    >
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    aria-current={item.active ? 'page' : undefined}
                                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                                        item.active
                                            ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span className="hidden sm:inline">{item.label}</span>
                                    <span className="sr-only sm:hidden">{item.label}</span>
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
                            className="p-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                            {isDark ? (
                                <Sun className="w-4 h-4" aria-hidden="true" />
                            ) : (
                                <Moon className="w-4 h-4" aria-hidden="true" />
                            )}
                        </button>
                        {headerAction}
                    </div>
                </div>
            </header>

            <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-7">
                {children}
            </main>

            <div aria-live="polite" aria-atomic="true" className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:max-w-sm">
                {toast && (
                    <div
                        role="status"
                        className={`flex items-center justify-between gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                            toast.type === 'error'
                                ? 'bg-rose-50 dark:bg-rose-950 text-rose-900 dark:text-rose-100 border-rose-200 dark:border-rose-800'
                                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
                        }`}
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            {toast.type === 'error' ? (
                                <AlertCircle
                                    className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0"
                                    aria-hidden="true"
                                />
                            ) : (
                                <CheckCircle2
                                    className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0"
                                    aria-hidden="true"
                                />
                            )}
                            <span className="leading-snug">{toast.message}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            className="p-0.5 rounded opacity-75 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                            aria-label="Dismiss notification"
                        >
                            <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
