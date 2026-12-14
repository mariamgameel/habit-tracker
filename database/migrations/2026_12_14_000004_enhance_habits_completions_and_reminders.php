<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('habits', function (Blueprint $table) {
            $table->unsignedTinyInteger('weekly_target')->nullable()->after('schedule_days');
            $table->string('category', 40)->nullable()->after('description');
            $table->date('paused_at')->nullable()->after('start_date');
        });

        Schema::table('habit_completions', function (Blueprint $table) {
            $table->string('note', 280)->nullable()->after('completed_date');
        });

        Schema::table('habit_reminders', function (Blueprint $table) {
            $table->timestamp('snoozed_until')->nullable()->after('last_sent_date');
            $table->date('dismissed_missed_date')->nullable()->after('snoozed_until');
        });
    }

    public function down(): void
    {
        Schema::table('habit_reminders', function (Blueprint $table) {
            $table->dropColumn(['snoozed_until', 'dismissed_missed_date']);
        });

        Schema::table('habit_completions', function (Blueprint $table) {
            $table->dropColumn('note');
        });

        Schema::table('habits', function (Blueprint $table) {
            $table->dropColumn(['weekly_target', 'category', 'paused_at']);
        });
    }
};
