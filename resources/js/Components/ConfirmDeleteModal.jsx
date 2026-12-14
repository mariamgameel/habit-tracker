import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDeleteModal({ open, habitName, onCancel, onConfirm, processing = false }) {
    return (
        <Modal open={open} onClose={onCancel} titleId="delete-habit-title" maxWidth="max-w-md">
            <div className="p-6">
                <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                        <h2 id="delete-habit-title" className="text-base font-semibold text-slate-900 dark:text-white">
                            Delete "{habitName}"?
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                            This permanently deletes this habit, its completion history, and any configured reminder.
                            Consider pausing instead if you want to preserve your history.
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={processing}
                        className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={processing}
                        className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                        {processing ? 'Deleting...' : 'Delete Habit'}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
