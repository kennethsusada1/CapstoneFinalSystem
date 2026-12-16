<?php

namespace App\Services;

use App\Models\LearningNeedsAnalysis;

class CompetencyScale
{
    public static function definition(): array
    {
        static $definition;

        return $definition ??= json_decode(file_get_contents(resource_path('models/competency_rubric.json')), true, 512, JSON_THROW_ON_ERROR);
    }

    public static function rating(mixed $value): ?float
    {
        if (! is_numeric($value)) {
            return null;
        }

        $score = (float) $value;

        return is_finite($score) && $score >= 0 && $score <= 4 ? $score : null;
    }

    public static function classify(mixed $value): ?array
    {
        $score = self::rating($value);

        if ($score === null) {
            return null;
        }

        foreach (array_reverse(self::definition()['bands']) as $band) {
            if ($score >= $band['minimum']) {
                return [...$band, 'score' => $score];
            }
        }

        return null;
    }

    public static function assess(LearningNeedsAnalysis $entry): array
    {
        $employee = $entry->skill_assessments ?? [];
        $supervisor = $entry->supervisor_skill_assessments ?? [];
        $skills = [];
        $counts = array_fill_keys(['high', 'moderate', 'low', 'minimal'], 0);

        foreach (array_unique([...array_keys($employee), ...array_keys($supervisor)]) as $skill) {
            $reviewed = self::rating($supervisor[$skill] ?? null);
            $band = self::classify($reviewed ?? ($employee[$skill] ?? null));

            if ($band === null) {
                continue;
            }

            $counts[$band['training_need_level']]++;
            $skills[] = [...$band, 'competency_name' => $skill, 'rating_source' => $reviewed === null ? 'employee' : 'supervisor'];
        }

        $lowest = $skills === [] ? null : min(array_column($skills, 'score'));
        $overall = self::classify($lowest);

        return [
            'rubric_version' => self::definition()['version'],
            'training_need_level' => $overall['training_need_level'] ?? null,
            'competency_level' => $overall['competency_level'] ?? null,
            'percentage_min' => $overall['percentage_min'] ?? null,
            'percentage_max' => $overall['percentage_max'] ?? null,
            'training_needed' => $overall['requires_training'] ?? null,
            'priority' => $overall['priority'] ?? null,
            'rated_skills' => count($skills),
            'counts' => $counts,
            'skills' => $skills,
        ];
    }
}
