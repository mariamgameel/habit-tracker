<?php

namespace Tests\Feature;

use App\Models\AppSetting;
use App\Models\Habit;
use App\Models\HabitReminder;
use App\Services\HabitScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class HabitBackupTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow(Carbon::parse('2026-12-14 10:00:00', 'UTC'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_json_and_csv_exports_include_habits_notes_pauses_and_reminders(): void
    {
        AppSetting::setPreference(AppSetting::KEY_THEME, 'dark');
        AppSetting::setPreference(AppSetting::KEY_WEEK_STARTS_ON, 7);

        $habit = Habit::create([
            'name' => 'Read 10 pages',
            'description' => 'Before bed',
            'category' => 'Learning',
            'schedule_type' => Habit::SCHEDULE_WEEKLY_TARGET,
            'weekly_target' => 4,
            'start_date' => '2026-12-01',
        ]);

        $habit->completions()->create([
            'completed_date' => '2026-12-10',
            'note' => '=SUM(1,2) finished chapter 3',
        ]);

        HabitReminder::create([
            'habit_id' => $habit->id,
            'reminder_time' => '21:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'Africa/Cairo',
        ]);

        (new HabitScheduleService)->pauseHabit($habit, Carbon::parse('2026-12-12'));

        // JSON Export
        $jsonResponse = $this->get('/backup/export/json')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/json; charset=UTF-8');

        $payload = json_decode($jsonResponse->getContent(), true);
        $this->assertSame(1, $payload['schema_version']);
        $this->assertSame('dark', $payload['preferences']['theme']);
        $this->assertSame(7, $payload['preferences']['week_starts_on']);
        $this->assertCount(1, $payload['habits']);
        $this->assertSame('Learning', $payload['habits'][0]['category']);
        $this->assertSame(4, $payload['habits'][0]['weekly_target']);
        $this->assertSame('2026-12-12', $payload['habits'][0]['paused_at']);
        $this->assertCount(1, $payload['habits'][0]['pauses']);
        $this->assertSame('=SUM(1,2) finished chapter 3', $payload['habits'][0]['completions'][0]['note']);
        $this->assertSame('21:00', $payload['habits'][0]['reminder']['reminder_time']);

        // CSV Export (verifies formula escaping)
        $csvResponse = $this->get('/backup/export/csv')
            ->assertOk()
            ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        $csv = $csvResponse->getContent();
        $this->assertStringContainsString('Habit Name', $csv);
        $this->assertStringContainsString('Read 10 pages', $csv);
        $this->assertStringContainsString("'=SUM(1,2) finished chapter 3", $csv);
    }

    public function test_merge_import_deduplicates_habits_completions_and_preserves_existing_reminders(): void
    {
        $existing = Habit::create([
            'name' => 'Read 10 pages',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-01',
        ]);
        $existing->completions()->create(['completed_date' => '2026-12-10', 'note' => null]);
        HabitReminder::create([
            'habit_id' => $existing->id,
            'reminder_time' => '08:00',
            'repeat_type' => HabitReminder::REPEAT_DAILY,
            'enabled' => true,
            'timezone' => 'UTC',
        ]);

        $backup = [
            'schema_version' => 1,
            'habits' => [
                [
                    // Case-insensitive match with existing habit
                    'name' => 'read 10 pages',
                    'schedule_type' => 'daily',
                    'start_date' => '2026-12-01',
                    'completions' => [
                        ['completed_date' => '2026-12-10', 'note' => 'Imported note fills blank'],
                        ['completed_date' => '2026-12-11', 'note' => 'New date'],
                    ],
                    'reminder' => [
                        'reminder_time' => '22:00',
                        'repeat_type' => 'daily',
                        'enabled' => true,
                        'timezone' => 'UTC',
                    ],
                ],
                [
                    'name' => 'Workout',
                    'category' => 'Health',
                    'schedule_type' => 'weekly_target',
                    'weekly_target' => 3,
                    'start_date' => '2026-12-01',
                    'completions' => [
                        ['completed_date' => '2026-12-12', 'note' => '5k run'],
                    ],
                    'reminder' => [
                        'reminder_time' => '07:30',
                        'repeat_type' => 'weekdays',
                        'repeat_days' => [1, 3, 5],
                        'enabled' => true,
                        'timezone' => 'UTC',
                    ],
                ],
            ],
        ];

        $file = UploadedFile::fake()->createWithContent('backup.json', json_encode($backup));

        $this->post('/backup/import', [
            'backup_file' => $file,
            'mode' => 'merge',
        ])->assertRedirect(route('settings.index'))->assertSessionHas('success');

        $this->assertDatabaseCount('habits', 2);
        $this->assertDatabaseCount('habit_completions', 3); // 1 skipped duplicate + 2 added
        $this->assertDatabaseHas('habit_completions', [
            'habit_id' => $existing->id,
            'completed_date' => '2026-12-10',
            'note' => 'Imported note fills blank',
        ]);

        // Existing reminder must NOT be overwritten during merge
        $this->assertSame('08:00', $existing->reminder()->first()->reminder_time);

        // New habit reminder imported cleanly
        $workout = Habit::where('name', 'Workout')->firstOrFail();
        $this->assertSame('07:30', $workout->reminder()->first()->reminder_time);
    }

    public function test_replace_import_restores_full_snapshot_and_invalid_json_preserves_existing_data(): void
    {
        Habit::create([
            'name' => 'Old Habit',
            'schedule_type' => Habit::SCHEDULE_DAILY,
            'start_date' => '2026-12-01',
        ]);

        $unconfirmedBackup = UploadedFile::fake()->createWithContent('unconfirmed.json', json_encode([
            'schema_version' => 1,
            'habits' => [],
        ]));
        $this->post('/backup/import', [
            'backup_file' => $unconfirmedBackup,
            'mode' => 'replace',
        ])->assertSessionHasErrors('confirm_replace');

        $this->assertDatabaseHas('habits', ['name' => 'Old Habit']);

        // Invalid JSON must fail validation and keep Old Habit intact
        $badFile = UploadedFile::fake()->createWithContent('bad.json', '{not valid json');
        $this->post('/backup/import', [
            'backup_file' => $badFile,
            'mode' => 'replace',
            'confirm_replace' => true,
        ])->assertSessionHasErrors('backup_file');

        $this->assertDatabaseHas('habits', ['name' => 'Old Habit']);

        // Unsupported schema version rejected
        $wrongVersion = UploadedFile::fake()->createWithContent('v99.json', json_encode([
            'schema_version' => 99,
            'habits' => [],
        ]));
        $this->post('/backup/import', [
            'backup_file' => $wrongVersion,
            'mode' => 'replace',
            'confirm_replace' => true,
        ])->assertSessionHasErrors('schema_version');

        $this->assertDatabaseHas('habits', ['name' => 'Old Habit']);

        // Valid replace restore swaps cleanly
        $validBackup = UploadedFile::fake()->createWithContent('restore.json', json_encode([
            'schema_version' => 1,
            'preferences' => [
                'theme' => 'dark',
                'week_starts_on' => 7,
                'daily_goal_percent' => 90,
            ],
            'habits' => [
                [
                    'name' => 'Restored Habit',
                    'category' => 'Work',
                    'schedule_type' => 'daily',
                    'start_date' => '2026-12-05',
                    'completions' => [
                        ['completed_date' => '2026-12-06', 'note' => 'Day 1'],
                    ],
                ],
            ],
        ]));

        $this->post('/backup/import', [
            'backup_file' => $validBackup,
            'mode' => 'replace',
            'confirm_replace' => true,
        ])->assertRedirect(route('settings.index'))->assertSessionHas('success');

        $this->assertDatabaseMissing('habits', ['name' => 'Old Habit']);
        $this->assertDatabaseHas('habits', ['name' => 'Restored Habit', 'category' => 'Work']);
        $this->assertSame('dark', AppSetting::preferences()['theme']);
        $this->assertSame(90, AppSetting::preferences()['daily_goal_percent']);
    }
}
