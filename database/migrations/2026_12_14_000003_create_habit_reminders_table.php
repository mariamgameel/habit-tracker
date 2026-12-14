<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('habit_reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('habit_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('reminder_time', 5); // HH:MM (24-hour local time)
            $table->string('repeat_type', 20)->default('daily');
            $table->json('repeat_days')->nullable();
            $table->boolean('enabled')->default(true);
            $table->string('timezone', 64)->nullable();
            $table->date('last_sent_date')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('habit_reminders');
    }
};
