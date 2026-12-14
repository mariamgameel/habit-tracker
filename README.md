# Habit Tracker Desktop App

A local-first desktop Habit Tracker built with **Laravel**, **NativePHP for Desktop**, **Inertia.js**, **React**, **Tailwind CSS**, and **SQLite**.

## Features

- **Habit List & Daily Summary**: View all habits with today's status, schedule, current/longest streak, and daily completion progress (`X of Y habits completed today`).
- **Create, Edit & Delete Habits**: Set a name, optional description, daily or weekday schedule, and start date, with confirmation before deleting a habit and its history.
- **Same-Day Completion & Undo**: Mark habits complete for today, undo on the same day, with duplicate completions prevented at both the application and SQLite database layers.
- **Monthly Habit History**: Inspect past activity month by month, clearly marking completed, missed, pending, and upcoming scheduled days.
- **Streaks**: Automatically tracks current and longest consecutive scheduled-day streaks while skipping unscheduled rest days.
- **Desktop Habit Reminders**: Set per-habit reminder times and repeat days, pause/resume reminders, send test notifications, and receive native OS desktop notifications (automatically skipping habits already completed that day).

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

> **Windows 10/11 Dev Notifications:** During local development (`php artisan native:run`), run `powershell -ExecutionPolicy Bypass -File scripts/register-windows-notifications.ps1` once to register the app's `AppUserModelId` (`com.habittracker.desktop`) so Windows displays desktop toast notifications.

### Build a Standalone Installer

```bash
npm run build
php artisan native:build
```

## Running Tests

```bash
php artisan test
```
