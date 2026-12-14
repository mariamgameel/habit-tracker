<?php

namespace App\Providers;

use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use Native\Desktop\Events\Notifications\NotificationClicked;
use Native\Desktop\Facades\Window;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // When a user clicks a desktop habit reminder notification,
        // bring the main Habit Tracker window to the front.
        Event::listen(NotificationClicked::class, function (NotificationClicked $event): void {
            if (is_string($event->reference) && str_starts_with($event->reference, 'habit-reminder-')) {
                Window::open('main');
            }
        });
    }
}
