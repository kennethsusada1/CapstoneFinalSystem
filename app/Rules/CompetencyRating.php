<?php

namespace App\Rules;

use App\Services\CompetencyScale;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class CompetencyRating implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value !== 'N/A' && CompetencyScale::rating($value) === null) {
            $fail('The :attribute must be N/A or a score from 0 to 4.');
        }
    }
}
