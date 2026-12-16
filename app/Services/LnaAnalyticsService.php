<?php

namespace App\Services;

use App\Models\LearningNeedsAnalysis;
use App\Models\TrainingApplication;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Throwable;

class LnaAnalyticsService
{
    /** @var array<string, mixed>|null */
    private ?array $model = null;

    private bool $modelLoaded = false;

    public function __construct(
        private readonly StaticLnaAnalyticsService $staticFallback,
    ) {}

    /**
     * Generate model-backed analytics for a supervisor-reviewed LNA.
     *
     * @return array{prescriptive_skills_gap: string, predictive_training_recommendation: string|null, training_needed: bool|null, training_need_probability: float|null, analytics_model_version: string, recommendations: array<int, array<string, mixed>>}
     */
    public function generate(LearningNeedsAnalysis $entry): array
    {
        $model = $this->model();

        if ($model === null) {
            return $this->fallbackAnalytics($entry);
        }

        $entry->loadMissing('user.employeeRecord');
        $employeeRatings = collect($entry->skill_assessments ?? []);
        $fallback = $this->staticFallback->generate($entry);
        $employeeRecord = $entry->user->employeeRecord;
        $asOf = $entry->submitted_on ?? $entry->created_at ?? now();
        $trainingCount = TrainingApplication::query()
            ->where('user_id', $entry->user_id)
            ->where(fn ($query) => $query->where('status', 'completed')->orWhere('is_attended', true))
            ->where(fn ($query) => $query->whereBetween('completed_on', [
                $asOf->copy()->subYears(3)->toDateString(),
                $asOf->toDateString(),
            ])->orWhere(fn ($legacy) => $legacy->whereNull('completed_on')->whereBetween('created_at', [
                $asOf->copy()->subYears(3),
                $asOf,
            ])))
            ->count();
        $ipcrRatings = $employeeRecord?->performanceRecords
            ?->whereBetween('review_year', [$asOf->year - 3, $asOf->year])
            ->pluck('ipcr_rating')
            ->filter(fn ($rating): bool => is_numeric($rating)) ?? collect();
        $ipcrRating = $ipcrRatings->isNotEmpty()
            ? round((float) $ipcrRatings->avg(), 2)
            : $this->numeric($entry->ipcr_rating);
        $yearsOfService = $employeeRecord?->hire_date === null
            ? null
            : max(0, $employeeRecord->hire_date->diffInYears($asOf));
        $recommendationCatalog = $model['recommendation_catalog'] ?? [];

        $assessment = CompetencyScale::assess($entry);
        $predictions = collect($assessment['skills'])
            ->map(function (array $assessed) use ($model, $employeeRatings, $trainingCount, $recommendationCatalog, $fallback, $employeeRecord, $ipcrRating, $yearsOfService): array {
                $skill = $assessed['competency_name'];
                $employeeScore = $this->rating($employeeRatings->get($skill)) ?? $assessed['score'];
                $supervisorScore = $assessed['score'];
                $catalog = $recommendationCatalog[strtolower(trim($skill))] ?? [];
                $requiredLevel = (float) ($catalog['required_level'] ?? 3);
                $skillGap = max(0, $requiredLevel - $supervisorScore);
                $inputs = [
                    'employee_assessment' => $employeeScore,
                    'required_level' => $requiredLevel,
                    'ipcr_rating' => $ipcrRating,
                    'trainings_last_3_years' => $trainingCount,
                    'years_of_service' => $yearsOfService,
                    'seniority_level' => $employeeRecord->seniority_level ?? $this->inferSeniority($employeeRecord?->position),
                    'role_family' => $employeeRecord?->role_family ?: $this->inferRoleFamily($employeeRecord?->position),
                    'education_level' => (string) ($employeeRecord->education_level ?? ''),
                    'employment_status' => (string) ($employeeRecord->employment_status ?? ''),
                    'competency_category' => (string) ($catalog['competency_category'] ?? ''),
                ];
                $probability = $this->predict($model, $inputs);
                $trainingTitle = (string) ($catalog['training_title'] ?? $fallback['predictive_training_recommendation']);
                $category = (string) ($catalog['competency_category'] ?? 'LNA skill development');
                $priority = $assessed['priority'];
                $trainingMetadata = $this->trainingMetadata($trainingTitle);

                return [
                    'competency_name' => $skill,
                    'competency_category' => $category,
                    'probability' => round($probability, 4),
                    'priority' => $priority,
                    'requires_training' => $assessed['requires_training'],
                    'assessed_score' => $assessed['score'],
                    '_assessment' => [...$assessed, 'predicted_training_need_level' => $this->predictTrainingNeed($model, $inputs)],
                    'training_title' => $trainingTitle,
                    'training_type' => $trainingMetadata['training_type'],
                    'provider' => $trainingMetadata['provider'],
                    'recommendation_text' => sprintf(
                        '%s: %s competency (%d-%d%%), score %.2f; %s need for training. Model training-need probability: %.1f%%.',
                        $skill, $assessed['competency_level'], $assessed['percentage_min'], $assessed['percentage_max'],
                        $assessed['score'], $assessed['training_need_level'], $probability * 100,
                    ),
                    'skill_gap' => round($skillGap, 2),
                ];
            })
            ->filter()
            ->sort(fn (array $a, array $b): int => ($a['assessed_score'] <=> $b['assessed_score']) ?: ($b['probability'] <=> $a['probability']))
            ->values();

        if ($predictions->isEmpty()) {
            return $this->fallbackAnalytics($entry);
        }

        $assessment['skills'] = $predictions->pluck('_assessment')->all();
        $overallProbability = (float) $predictions->max('probability');
        $recommendations = $predictions
            ->filter(fn (array $prediction): bool => $prediction['requires_training'])
            ->take(5)
            ->values()
            ->map(function (array $prediction, int $index): array {
                unset($prediction['skill_gap'], $prediction['requires_training'], $prediction['assessed_score'], $prediction['_assessment']);
                $prediction['rank'] = $index + 1;

                return $prediction;
            })
            ->all();
        $trainingNeeded = $assessment['training_needed'];
        $topRecommendation = $recommendations[0] ?? null;
        $assessedGaps = collect($assessment['skills'])->where('requires_training', true)->pluck('competency_name');
        $gapSummary = collect($recommendations)
            ->pluck('competency_name')
            ->merge($assessedGaps)
            ->unique()
            ->sort()
            ->values()
            ->implode(', ');
        if ($gapSummary === '') {
            $gapSummary = $recommendations === []
                ? 'No immediate training need predicted from the reviewed assessment.'
                : collect($recommendations)->pluck('competency_name')->implode(', ');
        }

        return [
            'prescriptive_skills_gap' => $gapSummary,
            'predictive_training_recommendation' => $topRecommendation['training_title'] ?? null,
            'training_needed' => $trainingNeeded,
            'training_need_probability' => round($overallProbability, 4),
            'analytics_model_version' => (string) ($model['model_version'] ?? 'lna-logistic-unknown'),
            'competency_assessment' => $assessment,
            'recommendations' => $recommendations,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function recommendation(LearningNeedsAnalysis $entry): array
    {
        $entry->loadMissing('recommendations');
        $competencyAssessment = $entry->competency_assessment ?? CompetencyScale::assess($entry);
        $recommendations = $entry->recommendations
            ->sortBy('rank')
            ->values();

        if ($recommendations->isEmpty()) {
            if ($entry->training_needed !== true) {
                return [
                    'lna_id' => $entry->id,
                    'focus_area' => $entry->focus_area,
                    'priority_level' => $entry->priority_level,
                    'prescriptive_skills_gap' => $entry->prescriptive_skills_gap,
                    'predictive_training_recommendation' => null,
                    'training_type' => null,
                    'provider' => null,
                    'track' => $entry->training_needed === false ? 'No immediate training need' : 'Assessment data incomplete',
                    'rationale' => $entry->training_needed === false
                        ? 'The reviewed employee and supervisor ratings did not identify a competency rated below 3.'
                        : 'A recommendation is unavailable because the reviewed assessment does not contain enough ratings.',
                    'training_needed' => $entry->training_needed,
                    'confidence_score' => null,
                    'training_need_probability' => null,
                    'model_version' => $entry->analytics_model_version,
                    'competency_assessment' => $competencyAssessment,
                    'ranked_recommendations' => [],
                ];
            }

            $fallbackRecommendation = $this->staticFallback->recommendation($entry);

            return [
                ...$fallbackRecommendation,
                'training_needed' => $entry->training_needed,
                'confidence_score' => $entry->training_need_probability,
                'training_need_probability' => $entry->training_need_probability === null ? null : (float) $entry->training_need_probability,
                'model_version' => $entry->analytics_model_version,
                'competency_assessment' => $competencyAssessment,
                'ranked_recommendations' => [],
            ];
        }

        $top = $recommendations->first();
        $courseRecommendations = $recommendations->where('training_title', $top->training_title);
        $courseProbability = (float) $courseRecommendations->max('probability');
        $courseSkills = $courseRecommendations->pluck('competency_name');
        $skills = collect($competencyAssessment['skills'] ?? [])->whereIn('competency_name', $courseSkills)->values();
        $worst = $skills->sortBy('score')->first();

        if ($worst !== null) {
            $competencyAssessment = [
                ...$competencyAssessment,
                'skills' => $skills->all(),
                'rated_skills' => $skills->count(),
                'counts' => collect(['high', 'moderate', 'low', 'minimal'])->mapWithKeys(fn ($level): array => [$level => $skills->where('training_need_level', $level)->count()])->all(),
                'training_need_level' => $worst['training_need_level'],
                'competency_level' => $worst['competency_level'],
                'percentage_min' => $worst['percentage_min'],
                'percentage_max' => $worst['percentage_max'],
                'training_needed' => $worst['requires_training'],
                'priority' => $worst['priority'],
            ];
        }

        return [
            'lna_id' => $entry->id,
            'focus_area' => $entry->focus_area,
            'priority_level' => $entry->priority_level,
            'prescriptive_skills_gap' => $courseSkills->unique()->implode(', '),
            'predictive_training_recommendation' => $top->training_title,
            'training_type' => $top->training_type,
            'provider' => $top->provider,
            'track' => $top->competency_category ?: 'LNA skill development',
            'rationale' => $top->recommendation_text,
            'training_needed' => (bool) $entry->training_needed,
            'confidence_score' => $courseProbability,
            'training_need_probability' => $courseProbability,
            'model_version' => $entry->analytics_model_version,
            'competency_assessment' => $competencyAssessment,
            'ranked_recommendations' => $recommendations->map(fn ($item): array => [
                'rank' => $item->rank,
                'competency_name' => $item->competency_name,
                'competency_category' => $item->competency_category,
                'probability' => (float) $item->probability,
                'priority' => $item->priority,
                'training_title' => $item->training_title,
                'training_type' => $item->training_type,
                'provider' => $item->provider,
                'recommendation_text' => $item->recommendation_text,
                'status' => $item->status,
            ])->all(),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function model(): ?array
    {
        if ($this->modelLoaded) {
            return $this->model;
        }

        $this->modelLoaded = true;
        $path = (string) config('services.lna.model_path');

        if ($path === '' || ! File::exists($path)) {
            Log::warning('LNA model artifact is missing; reviewed ratings analysis will be used.', ['path' => $path]);

            return null;
        }

        try {
            $decoded = json_decode(File::get($path), true, 512, JSON_THROW_ON_ERROR);
            $dataSource = is_array($decoded) ? ($decoded['dataset']['source'] ?? null) : null;
            $isSynthetic = is_array($decoded) && ($decoded['dataset']['synthetic'] ?? true) === true;
            $syntheticDemoAllowed = app()->environment(['local', 'testing'])
                || (bool) config('services.lna.demo_mode', false);

            if (! is_array($decoded)
                || ($isSynthetic && (! $syntheticDemoAllowed || $dataSource !== 'synthetic'))
                || (! $isSynthetic && ! in_array($dataSource, ['database', 'validated'], true))) {
                Log::warning('LNA model provenance is not permitted in this environment.', [
                    'path' => $path,
                    'data_source' => $dataSource,
                    'synthetic' => $isSynthetic,
                    'environment' => app()->environment(),
                ]);

                return null;
            }

            if (($decoded['target_definition']['version'] ?? null) !== CompetencyScale::definition()['version']
                || ! isset($decoded['competency_classification']['classes'])
                || count(array_intersect(['high', 'moderate', 'low', 'minimal'], $decoded['competency_classification']['classes'])) !== 4) {
                Log::warning('The LNA artifact does not implement the active four-band competency rubric.');

                return null;
            }

            $schema = $decoded['feature_schema'] ?? [];
            $featureNames = is_array($schema['feature_names'] ?? null) ? $schema['feature_names'] : [];
            $leakedFeatures = array_intersect(['supervisor_assessment', 'skill_gap', 'training_needed', 'training_need_level', 'competency_level', 'competency_percentage_min', 'competency_percentage_max'], $featureNames);
            $validationMetrics = $decoded['validation']['metrics'] ?? [];
            $validationRows = (int) ($validationMetrics['rows'] ?? 0);
            $rocAuc = is_numeric($validationMetrics['roc_auc'] ?? null) ? (float) $validationMetrics['roc_auc'] : null;
            $minimumRows = (int) config('services.lna.auto_training.min_validation_rows', 30);
            $minimumRocAuc = (float) config('services.lna.auto_training.min_validation_roc_auc', 0.70);

            if ($featureNames === [] || $leakedFeatures !== [] || $validationRows < $minimumRows || $rocAuc === null || $rocAuc < $minimumRocAuc) {
                Log::warning('LNA model artifact failed runtime validation; rule-based ratings analysis will be used.', [
                    'path' => $path,
                    'validation_rows' => $validationRows,
                    'validation_roc_auc' => $rocAuc,
                    'leaked_features' => array_values($leakedFeatures),
                ]);

                return null;
            }

            $this->model = $decoded;
        } catch (Throwable $exception) {
            Log::warning('LNA model artifact could not be loaded; reviewed ratings analysis will be used.', [
                'path' => $path,
                'error' => $exception->getMessage(),
            ]);
        }

        return $this->model;
    }

    /**
     * @param  array<string, mixed>  $model
     * @param  array<string, mixed>  $inputs
     */
    private function featureVector(array $schema, array $inputs): array
    {
        $values = [];
        foreach ($schema['feature_names'] ?? [] as $featureName) {
            $value = 0.0;
            if (in_array($featureName, $schema['numeric_features'] ?? [], true)) {
                $mean = (float) ($schema['numeric_means'][$featureName] ?? 0);
                $scale = (float) ($schema['numeric_scales'][$featureName] ?? 1);
                $value = (($this->numeric($inputs[$featureName] ?? null) ?? $mean) - $mean) / ($scale ?: 1);
            } else {
                foreach ($schema['categorical_features'] ?? [] as $field) {
                    $prefix = $field.'=';
                    if (str_starts_with($featureName, $prefix)) {
                        $value = trim((string) ($inputs[$field] ?? '')) === substr($featureName, strlen($prefix)) ? 1.0 : 0.0;
                        break;
                    }
                }
            }
            $values[] = $value;
        }

        return $values;
    }

    private function predict(array $model, array $inputs): float
    {
        $schema = $model['feature_schema'] ?? [];
        $score = (float) ($schema['intercept'] ?? 0);
        foreach ($this->featureVector($schema, $inputs) as $index => $value) {
            $score += $value * (float) ($schema['weights'][$index] ?? 0);
        }

        return 1 / (1 + exp(-max(-35, min(35, $score))));
    }

    private function predictTrainingNeed(array $model, array $inputs): ?string
    {
        $classification = $model['competency_classification'] ?? null;
        if (! is_array($classification)) {
            return null;
        }
        $vector = $this->featureVector($model['feature_schema'], $inputs);
        $scores = [];
        foreach ($classification['classes'] as $index => $label) {
            $score = (float) $classification['intercepts'][$index];
            foreach ($vector as $column => $value) {
                $score += $value * (float) $classification['weights'][$index][$column];
            }
            $scores[$label] = $score;
        }
        arsort($scores);

        return array_key_first($scores);
    }

    /**
     * @return array{prescriptive_skills_gap: string, predictive_training_recommendation: string|null, training_needed: bool|null, training_need_probability: float|null, analytics_model_version: string, recommendations: array<int, mixed>}
     */
    private function fallbackAnalytics(LearningNeedsAnalysis $entry): array
    {
        $entry->loadMissing('user.employeeRecord');
        $fallback = $this->staticFallback->generate($entry);
        $assessment = CompetencyScale::assess($entry);
        $gaps = collect($assessment['skills'])->where('requires_training', true)->pluck('competency_name');
        $trainingNeeded = $assessment['training_needed'];
        $gapSummary = match ($trainingNeeded) {
            true => $gaps->implode(', '),
            false => 'No immediate competency gap identified in reviewed ratings.',
            default => 'Training need could not be determined because the reviewed assessment contains no valid competency ratings.',
        };

        return [
            'prescriptive_skills_gap' => $gapSummary,
            'predictive_training_recommendation' => $trainingNeeded === true
                ? $fallback['predictive_training_recommendation']
                : null,
            'training_needed' => $trainingNeeded,
            'training_need_probability' => null,
            'analytics_model_version' => CompetencyScale::definition()['version'],
            'competency_assessment' => $assessment,
            'recommendations' => [],
        ];
    }

    private function rating(mixed $value): ?float
    {
        return CompetencyScale::rating($value);
    }

    private function numeric(mixed $value): ?float
    {
        return is_numeric($value) ? (float) $value : null;
    }

    private function inferSeniority(?string $position): ?int
    {
        $position = strtolower((string) $position);

        return match (true) {
            str_contains($position, 'director') || str_contains($position, 'chief') => 4,
            str_contains($position, 'supervisor') || str_contains($position, 'manager') => 3,
            str_contains($position, 'senior') => 3,
            str_contains($position, 'aide') || str_contains($position, 'assistant') => 1,
            $position !== '' => 2,
            default => null,
        };
    }

    private function inferRoleFamily(?string $position): string
    {
        $position = strtolower((string) $position);

        return match (true) {
            str_contains($position, 'ict') || str_contains($position, 'information technology') || str_contains($position, 'programmer') => 'ict',
            str_contains($position, 'account') => 'accounting',
            str_contains($position, 'procurement') || str_contains($position, 'bids') => 'procurement',
            str_contains($position, 'legal') || str_contains($position, 'attorney') => 'legal',
            str_contains($position, 'nurse') || str_contains($position, 'medical') => 'health',
            default => '',
        };
    }

    /**
     * @return array{training_type: string, provider: string|null}
     */
    private function trainingMetadata(string $trainingTitle): array
    {
        $lower = strtolower($trainingTitle);

        return [
            'training_type' => str_contains($lower, 'project') || str_contains($lower, 'digital') ? 'Invitational' : 'In-house',
            'provider' => null,
        ];
    }
}
