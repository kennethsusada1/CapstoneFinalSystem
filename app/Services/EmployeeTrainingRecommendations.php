<?php

namespace App\Services;

use App\Models\LearningNeedsAnalysis;
use App\Models\TrainingApplication;
use Illuminate\Support\Collection;

class EmployeeTrainingRecommendations
{
    public function __construct(private readonly LnaAnalyticsService $analytics) {}

    /**
     * @param  Collection<int, LearningNeedsAnalysis>  $entries
     * @param  Collection<int, TrainingApplication>  $trainings
     * @return Collection<int, array<string, mixed>>
     */
    public function forEntries(Collection $entries, Collection $trainings): Collection
    {
        return $entries
            ->filter(fn (LearningNeedsAnalysis $entry): bool => $entry->status === 'reviewed'
                && $entry->analytics_generated_at !== null
                && $entry->training_needed === true
                && filled($entry->predictive_training_recommendation))
            ->sort(fn (LearningNeedsAnalysis $a, LearningNeedsAnalysis $b): int => (($b->reviewed_at ?? $b->created_at)?->getTimestamp() <=> ($a->reviewed_at ?? $a->created_at)?->getTimestamp()) ?: ($b->id <=> $a->id))
            ->map(fn (LearningNeedsAnalysis $entry): array => [
                ...$this->analytics->recommendation($entry),
                'reviewed_at' => $entry->reviewed_at?->toDateString(),
            ])
            ->filter(fn (array $item): bool => filled($item['predictive_training_recommendation']))
            ->map(function (array $item) use ($trainings): array {
                $item['source_lna_ids'] = [$item['lna_id']];
                $matches = $this->matchingApplications($item, $trainings);
                $application = $matches->first(fn ($training): bool => in_array($training->status, ['applied', 'ongoing'], true)
                    && $training->secretariat_status !== 'returned')
                    ?? $matches->first(fn ($training): bool => $training->secretariat_status !== 'returned')
                    ?? $matches->first();

                return [
                    ...$item,
                    'has_application' => $application !== null && $application->secretariat_status !== 'returned',
                    'application_id' => $application?->id,
                    'application_status' => match (true) {
                        $application === null => 'Available',
                        $application->secretariat_status === 'returned' => 'Returned for correction',
                        $application->status === 'ongoing' => 'Approved / Ongoing',
                        $application->status === 'completed' => 'Completed',
                        $application->status === 'rejected' => 'HRDC disapproved',
                        default => 'Applied',
                    },
                ];
            })->values();
    }

    /**
     * Show only the top recommendation for the latest reviewed assessment.
     * Older training needs must not replace a newer review with no training need.
     *
     * @param  Collection<int, LearningNeedsAnalysis>  $entries
     * @param  Collection<int, TrainingApplication>  $trainings
     * @return Collection<int, array<string, mixed>>
     */
    public function forLatestReview(Collection $entries, Collection $trainings): Collection
    {
        $latest = $entries->where('status', 'reviewed')
            ->sort(fn (LearningNeedsAnalysis $a, LearningNeedsAnalysis $b): int => (($b->reviewed_at ?? $b->created_at)?->getTimestamp() <=> ($a->reviewed_at ?? $a->created_at)?->getTimestamp()) ?: ($b->id <=> $a->id))
            ->take(1);

        return $this->forEntries($latest, $trainings);
    }

    /** @return Collection<int, TrainingApplication> */
    public function matchingApplications(array $recommendation, Collection $trainings): Collection
    {
        return $trainings->where('learning_needs_analysis_id', $recommendation['lna_id'])->values();
    }
}
