<?php

namespace App\Http\Requests;

use App\Models\HabitReminder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpsertHabitReminderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->input('repeat_type') === HabitReminder::REPEAT_DAILY) {
            $this->merge(['repeat_days' => null]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'reminder_time' => ['required', 'date_format:H:i'],
            'repeat_type' => ['required', Rule::in([HabitReminder::REPEAT_DAILY, HabitReminder::REPEAT_WEEKDAYS])],
            'repeat_days' => ['required_if:repeat_type,weekdays', 'nullable', 'array', 'min:1'],
            'repeat_days.*' => ['integer', 'between:1,7'],
            'enabled' => ['boolean'],
            'timezone' => ['nullable', 'string', 'timezone:all'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'reminder_time.required' => 'Please choose a reminder time.',
            'reminder_time.date_format' => 'Please enter a valid time (HH:MM).',
            'repeat_days.required_if' => 'Please choose at least one day to repeat.',
            'repeat_days.min' => 'Please choose at least one day to repeat.',
        ];
    }
}
