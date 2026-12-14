<?php

use App\Http\Controllers\HabitCompletionController;
use App\Http\Controllers\HabitController;
use App\Http\Controllers\HabitReminderController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HabitController::class, 'index'])->name('habits.index');
Route::post('/habits', [HabitController::class, 'store'])->name('habits.store');
Route::get('/habits/{habit}', [HabitController::class, 'show'])->name('habits.show');
Route::put('/habits/{habit}', [HabitController::class, 'update'])->name('habits.update');
Route::delete('/habits/{habit}', [HabitController::class, 'destroy'])->name('habits.destroy');

Route::post('/habits/{habit}/toggle', [HabitCompletionController::class, 'toggleToday'])->name('habits.toggle');
Route::post('/habits/{habit}/complete', [HabitCompletionController::class, 'completeToday'])->name('habits.complete');
Route::delete('/habits/{habit}/complete', [HabitCompletionController::class, 'undoToday'])->name('habits.undo');

Route::put('/habits/{habit}/reminder', [HabitReminderController::class, 'upsert'])->name('habits.reminder.upsert');
Route::patch('/habits/{habit}/reminder/toggle', [HabitReminderController::class, 'toggle'])->name('habits.reminder.toggle');
Route::delete('/habits/{habit}/reminder', [HabitReminderController::class, 'destroy'])->name('habits.reminder.destroy');
Route::post('/habits/{habit}/reminder/test', [HabitReminderController::class, 'test'])->name('habits.reminder.test');
