<?php

use App\Http\Controllers\HabitBackupController;
use App\Http\Controllers\HabitCompletionController;
use App\Http\Controllers\HabitController;
use App\Http\Controllers\HabitInsightsController;
use App\Http\Controllers\HabitReminderController;
use App\Http\Controllers\SettingsController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HabitController::class, 'index'])->name('habits.index');
Route::post('/habits', [HabitController::class, 'store'])->name('habits.store');
Route::get('/habits/{habit}', [HabitController::class, 'show'])->name('habits.show');
Route::put('/habits/{habit}', [HabitController::class, 'update'])->name('habits.update');
Route::delete('/habits/{habit}', [HabitController::class, 'destroy'])->name('habits.destroy');

Route::post('/habits/{habit}/pause', [HabitController::class, 'pause'])->name('habits.pause');
Route::post('/habits/{habit}/resume', [HabitController::class, 'resume'])->name('habits.resume');

Route::post('/habits/{habit}/toggle', [HabitCompletionController::class, 'toggleToday'])->name('habits.toggle');
Route::post('/habits/{habit}/complete', [HabitCompletionController::class, 'completeToday'])->name('habits.complete');
Route::delete('/habits/{habit}/complete', [HabitCompletionController::class, 'undoToday'])->name('habits.undo');
Route::patch('/habits/{habit}/note', [HabitCompletionController::class, 'updateNote'])->name('habits.note');

Route::put('/habits/{habit}/reminder', [HabitReminderController::class, 'upsert'])->name('habits.reminder.upsert');
Route::patch('/habits/{habit}/reminder/toggle', [HabitReminderController::class, 'toggle'])->name('habits.reminder.toggle');
Route::post('/habits/{habit}/reminder/snooze', [HabitReminderController::class, 'snooze'])->name('habits.reminder.snooze');
Route::post('/habits/{habit}/reminder/dismiss-missed', [HabitReminderController::class, 'dismissMissed'])->name('habits.reminder.dismiss-missed');
Route::delete('/habits/{habit}/reminder', [HabitReminderController::class, 'destroy'])->name('habits.reminder.destroy');
Route::post('/habits/{habit}/reminder/test', [HabitReminderController::class, 'test'])->name('habits.reminder.test');

Route::get('/insights', [HabitInsightsController::class, 'index'])->name('insights.index');

Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
Route::put('/settings', [SettingsController::class, 'update'])->name('settings.update');

Route::get('/backup/export/json', [HabitBackupController::class, 'exportJson'])->name('backup.export.json');
Route::get('/backup/export/csv', [HabitBackupController::class, 'exportCsv'])->name('backup.export.csv');
Route::post('/backup/import', [HabitBackupController::class, 'import'])->name('backup.import');
