<?php

namespace App\Http\Requests;

use App\Models\Habit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateHabitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('name'))) {
            $this->merge(['name' => trim($this->input('name'))]);
        }

        if (is_string($this->input('description'))) {
            $trimmed = trim($this->input('description'));
            $this->merge(['description' => $trimmed === '' ? null : $trimmed]);
        }

        if (is_string($this->input('category'))) {
            $trimmed = trim($this->input('category'));
            $this->merge(['category' => $trimmed === '' ? null : $trimmed]);
        }

        if ($this->input('schedule_type') !== Habit::SCHEDULE_WEEKDAYS) {
            $this->merge(['schedule_days' => null]);
        }

        if ($this->input('schedule_type') !== Habit::SCHEDULE_WEEKLY_TARGET) {
            $this->merge(['weekly_target' => null]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'category' => ['nullable', 'string', 'max:40'],
            'schedule_type' => ['required', Rule::in([
                Habit::SCHEDULE_DAILY,
                Habit::SCHEDULE_WEEKDAYS,
                Habit::SCHEDULE_WEEKLY_TARGET,
            ])],
            'schedule_days' => ['required_if:schedule_type,weekdays', 'nullable', 'array', 'min:1'],
            'schedule_days.*' => ['integer', 'between:1,7'],
            'weekly_target' => ['required_if:schedule_type,weekly_target', 'nullable', 'integer', 'between:1,7'],
            'start_date' => ['sometimes', 'required', 'date'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Please enter a name for your habit.',
            'schedule_days.required_if' => 'Please choose at least one day of the week.',
            'schedule_days.min' => 'Please choose at least one day of the week.',
            'weekly_target.required_if' => 'Please choose how many times per week to complete this habit.',
            'weekly_target.between' => 'Weekly target must be between 1 and 7 days per week.',
        ];
    }
}
