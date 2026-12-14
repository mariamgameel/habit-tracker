import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { CheckCircle2, AlertCircle, X, Flame } from 'lucide-react';

export default function AppLayout({ children, headerAction = null, backHref = null, backLabel = 'All Habits' }) {
    const { flash } = usePage().props;
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success });
        } else if (flash?.error) {
            setToast({ type: 'error', message: flash.error });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(() => setToast(null), 3200);
        return () => clearTimeout(timer);
    }, [toast]);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
            <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200/80">
                <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        {backHref ? (
                            <Link
                                href={backHref}
                                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                            >
                                <span aria-hidden="true">&larr;</span>
                                <span>{backLabel}</span>
                            </Link>
                        ) : (
                            <Link href="/" className="flex items-center gap-2.5 group">
                                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/20 group-hover:bg-indigo-700 transition-colors">
                                    <Flame className="w-5 h-5" />
                                </div>
                                <div>
                                    <span className="font-semibold text-base tracking-tight text-slate-900 block leading-tight">
                                        Habit Tracker
                                    </span>
                                    <span className="text-xs text-slate-500 block leading-tight">
                                        Daily consistency
                                    </span>
                                </div>
                            </Link>
                        )}
                    </div>

                    {headerAction && <div className="shrink-0">{headerAction}</div>}
                </div>
            </header>

            <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-7">
                {children}
            </main>

            {toast && (
                <div className="fixed bottom-5 right-5 z-50 max-w-sm">
                    <div
                        role="status"
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                            toast.type === 'error'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-slate-900 text-white border-slate-800'
                        }`}
                    >
                        {toast.type === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        <span>{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            className="ml-1 opacity-70 hover:opacity-100 transition-opacity"
                            aria-label="Dismiss notification"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
