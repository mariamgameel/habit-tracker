<?php

namespace App\Providers;

use Native\Desktop\Contracts\ProvidesPhpIni;
use Native\Desktop\Facades\Menu;
use Native\Desktop\Facades\Window;

class NativeAppServiceProvider implements ProvidesPhpIni
{
    /**
     * Executed once the native desktop application boots.
     *
     * NativePHP calls this method inside the Electron shell to configure
     * native OS elements like the application menu bar and main window.
     */
    public function boot(): void
    {
        // Build a clean native desktop menu bar (File, Edit, View, Window, plus Habits navigation).
        Menu::create(
            Menu::app(),
            Menu::make(
                Menu::route('habits.index', "Today's Habits", 'CmdOrCtrl+1'),
                Menu::separator(),
                Menu::quit(),
            )->label('Habits'),
            Menu::edit(),
            Menu::view(),
            Menu::window(),
        );

        // Open the main desktop window pointing at our Laravel root route ('/').
        Window::open()
            ->id('main')
            ->title('Habit Tracker')
            ->route('habits.index')
            ->width(1040)
            ->height(760)
            ->minWidth(760)
            ->minHeight(560)
            ->rememberState()
            ->showDevTools(false);
    }

    /**
     * Return an array of php.ini directives to be set for the bundled PHP runtime.
     */
    public function phpIni(): array
    {
        return [
            'memory_limit' => '256M',
        ];
    }
}
