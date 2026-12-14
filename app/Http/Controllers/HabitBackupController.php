<?php

namespace App\Http\Controllers;

use App\Services\HabitBackupService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class HabitBackupController extends Controller
{
    public function exportJson(HabitBackupService $backupService): Response
    {
        $payload = $backupService->exportPayload();
        $filename = 'habit-tracker-backup-'.Carbon::today()->toDateString().'.json';

        return response(
            json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
            200,
            [
                'Content-Type' => 'application/json; charset=UTF-8',
                'Content-Disposition' => 'attachment; filename="'.$filename.'"',
            ],
        );
    }

    public function exportCsv(HabitBackupService $backupService): Response
    {
        $csv = $backupService->exportCsv();
        $filename = 'habit-tracker-history-'.Carbon::today()->toDateString().'.csv';

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    public function import(Request $request, HabitBackupService $backupService): RedirectResponse
    {
        $validated = $request->validate([
            'backup_file' => ['required', 'file', 'max:5120'],
            'mode' => ['required', Rule::in(['merge', 'replace'])],
            'confirm_replace' => ['exclude_unless:mode,replace', 'required', 'accepted'],
        ], [
            'backup_file.required' => 'Please choose a JSON backup file to restore.',
            'backup_file.max' => 'Backup file must be 5 MB or smaller.',
            'confirm_replace.required' => 'Confirm that you want to replace all current data.',
            'confirm_replace.accepted' => 'Confirm that you want to replace all current data.',
        ]);

        $raw = file_get_contents($validated['backup_file']->getRealPath());
        if ($raw === false) {
            return redirect()
                ->back()
                ->withErrors(['backup_file' => 'Could not read the uploaded backup file.']);
        }

        $summary = $backupService->importJson($raw, $validated['mode']);

        $parts = [];
        if ($summary['habits_created'] > 0) {
            $parts[] = "{$summary['habits_created']} habit".($summary['habits_created'] === 1 ? '' : 's').' created';
        }
        if ($summary['habits_merged'] > 0) {
            $parts[] = "{$summary['habits_merged']} merged";
        }
        if ($summary['completions_added'] > 0) {
            $parts[] = "{$summary['completions_added']} completion".($summary['completions_added'] === 1 ? '' : 's').' added';
        }
        if ($summary['completions_skipped'] > 0) {
            $parts[] = "{$summary['completions_skipped']} duplicate".($summary['completions_skipped'] === 1 ? '' : 's').' skipped';
        }
        if ($summary['reminders_imported'] > 0) {
            $parts[] = "{$summary['reminders_imported']} reminder".($summary['reminders_imported'] === 1 ? '' : 's').' imported';
        }

        $message = $parts !== []
            ? 'Backup imported: '.implode(', ', $parts).'.'
            : 'Backup imported (no new records to add).';

        return redirect()
            ->route('settings.index')
            ->with('success', $message);
    }
}
