# Habit Tracker Desktop App

A local-first desktop Habit Tracker built with **Laravel**, **NativePHP for Desktop**, **Inertia.js**, **React**, **Tailwind CSS**, and **SQLite**.

## Features

- **Habit List & Daily Summary**: View all habits grouped by active today, rest days, and paused habits, with daily progress (`X of Y habits completed today`), customizable daily goal target, and category filtering (`Health`, `Learning`, `Work`, `Mindfulness`, `Personal`, `Finance`).
- **Flexible Schedules & Pause/Resume**:
  - **Every day**, **Specific weekdays**, or **Weekly target** (e.g. `3x per week` respecting your Monday/Sunday start-of-week preference).
  - **Pause & Resume** any habit without losing history — paused intervals are preserved so paused days don't break streaks and are clearly marked as *Paused* (not *Missed*) in history.
- **Same-Day Completion, Undo & Optional Notes**: Mark habits complete for today, undo on the same day, attach optional short reflection notes visible in history, with duplicate completions prevented at both the application and SQLite database layers.
- **Monthly Habit History & Streaks**: Review month-by-month scheduled days (plus weekly target summaries for weekly-target habits) with automatic current and longest streaks (measured in days or weeks depending on schedule type).
- **Progress Insights (`/insights`)**:
  - 12-week keyboard-accessible activity heatmap.
  - Weekly (8-week) and Monthly (6-month) completion trend bar charts.
  - Category and per-habit filtering plus side-by-side habit comparison.
- **Data Backup & Portability (`/settings`)**:
  - Export full portable **JSON backups** (habits, schedules, pauses, completions, notes, reminders, preferences) or spreadsheet-friendly **CSV history**.
  - Safe transactional **JSON import / restore** supporting both **Merge** (deduplicating matching habits/completions and preserving existing reminders) and **Full Replace** (with explicit confirmation).
- **Desktop Habit Reminders**:
  - Per-habit reminder times, repeat days, local timezone detection, on/off toggle, test notifications, and **Snooze / Remind me later** (`15 min`, `30 min`, `1 hour`).
  - Automatically skips habits already completed that day or currently paused.
  - Shows a **Missed Reminders** banner on the dashboard if any reminder times passed while the app was closed.
- **User Preferences & Accessibility**:
  - Light, Dark, and System themes, Monday/Sunday week start, customizable daily goal percentage, and Launch at Login preference.
  - Keyboard shortcuts (`Ctrl+N` to add a habit, `Ctrl+1` Today, `Ctrl+2` Insights, `Ctrl+,` Settings), skip-to-content link, visible focus indicators, and ARIA labels.

## Requirements

- PHP 8.3+ & Composer
- Node.js 22+ & npm

## Getting Started

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan native:install
php artisan native:migrate
npm run build
```

### Run the Desktop App

```bash
# Launch desktop app with live Vite React hot-reload
composer native:dev

# Or launch directly using built assets
php artisan native:run
```

## Platform Notes & Limitations

- **Desktop Reminders While App Is Closed**: NativePHP runs Laravel's scheduler (`php artisan schedule:run`) automatically every minute **while the desktop app is open (including when minimized)**. OS notifications cannot fire while the app is completely quit; instead, any reminders whose scheduled time passed earlier that day appear in the dashboard's **Missed Reminders** banner when you reopen the app.
- **Windows 10/11 Dev Notifications**: Packaged installers (`php artisan native:build`) register the app's `AppUserModelId` automatically. During local development (`php artisan native:run`), run `powershell -ExecutionPolicy Bypass -File scripts/register-windows-notifications.ps1` once so Windows displays dev-mode toast notifications for `com.habittracker.desktop`.
- **Launch at Login**: Uses NativePHP's `App::openAtLogin()` API, which applies when running a packaged desktop build (`php artisan native:build`). Your preference is saved locally in SQLite either way.
- **IDE Terminals on Windows**: If running `php artisan native:run` inside an Electron-based editor terminal that exports `ELECTRON_RUN_AS_NODE=1`, clear it first (`Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue`).

### Build a Standalone Installer

```bash
npm run build
php artisan native:build
```

## Running Tests & Formatting

```bash
php artisan test
./vendor/bin/pint --test
npm run build
```
