<?php

namespace App\Console\Commands;

use App\Models\LearningNeedsAnalysis;
use App\Services\LnaAnalyticsService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RefreshLnaAnalytics extends Command
{
    protected $signature = 'lna:refresh-analytics';

    protected $description = 'Refresh reviewed LNA analytics using the active competency rubric and model';

    public function handle(LnaAnalyticsService $analytics): int
    {
        $count = 0;
        LearningNeedsAnalysis::query()->where('status', 'reviewed')->select('id')
            ->chunkById(100, function ($entries) use ($analytics, &$count): void {
                foreach ($entries as $candidate) {
                    DB::transaction(function () use ($candidate, $analytics, &$count): void {
                        $entry = LearningNeedsAnalysis::query()->with('recommendations')->lockForUpdate()->findOrFail($candidate->id);
                        if ($entry->status !== 'reviewed') {
                            return;
                        }
                        $statuses = $entry->recommendations->mapWithKeys(fn ($item): array => [
                            $item->competency_name.'|'.$item->training_title => $item->status,
                        ]);
                        $result = $analytics->generate($entry);
                        $recommendations = $result['recommendations'];
                        unset($result['recommendations']);
                        $entry->fill($result);
                        $entry->priority_level = $result['competency_assessment']['priority'] ?? $entry->priority_level;
                        $entry->analytics_generated_at = now();
                        $entry->save();
                        $entry->recommendations()->delete();
                        $entry->recommendations()->createMany(array_map(fn (array $item): array => [
                            ...$item,
                            'status' => $statuses->get($item['competency_name'].'|'.$item['training_title'], 'pending'),
                        ], $recommendations));
                        $count++;
                    });
                }
            });
        $this->info("Refreshed competency analytics for {$count} reviewed assessments.");

        return self::SUCCESS;
    }
}
