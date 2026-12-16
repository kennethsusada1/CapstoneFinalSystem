<?php

use App\Models\EmployeeRecord;
use App\Models\LearningNeedsAnalysis;
use App\Models\TrainingApplication;
use App\Models\User;
use App\Services\CompetencyScale;
use App\Services\EmployeeTrainingRecommendations;
use App\Services\LnaAnalyticsService;
use Carbon\CarbonInterface;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    Role::findOrCreate('employee', 'web');
});

function recommendationEmployee(): User
{
    $employee = User::factory()->create(['employee_id' => 'REC-001', 'office' => 'Operations']);
    $employee->assignRole('employee');
    EmployeeRecord::query()->create([
        'employee_id' => $employee->employee_id,
        'first_name' => 'Recommendation',
        'last_name' => 'Employee',
        'office' => 'Operations',
        'position' => 'Administrative Assistant',
    ]);

    return $employee;
}

function reviewedRecommendation(User $employee, string $title, CarbonInterface $reviewedAt, float $score = 1): LearningNeedsAnalysis
{
    $needsTraining = $score < 3;
    $entry = LearningNeedsAnalysis::query()->create([
        'user_id' => $employee->id,
        'employee_id' => $employee->employee_id,
        'focus_area' => $title,
        'competency_gap' => 'Reviewed technical writing competency.',
        'proposed_intervention' => 'Guided workplace application.',
        'skill_assessments' => ['Technical Writing' => (string) $score],
        'supervisor_skill_assessments' => ['Technical Writing' => (string) $score],
        'priority_level' => CompetencyScale::classify($score)['priority'],
        'status' => 'reviewed',
        'reviewed_at' => $reviewedAt,
        'analytics_generated_at' => now(),
        'training_needed' => $needsTraining,
        'training_need_probability' => $needsTraining ? 0.82 : 0.05,
        'prescriptive_skills_gap' => $needsTraining ? 'Technical Writing' : 'No immediate competency gap.',
        'predictive_training_recommendation' => $needsTraining ? $title : null,
        'analytics_model_version' => 'lna-logistic-competency-v2',
    ]);
    $entry->update(['competency_assessment' => CompetencyScale::assess($entry)]);
    if ($needsTraining) {
        $entry->recommendations()->create([
            'rank' => 1,
            'competency_name' => 'Technical Writing',
            'competency_category' => 'Communication',
            'probability' => 0.82,
            'priority' => $entry->priority_level,
            'training_title' => $title,
            'training_type' => 'In-house',
            'recommendation_text' => 'Develop technical writing through supervised practice.',
        ]);
    }

    return $entry;
}

test('the personal AI output shows one latest recommendation while the application form retains eligible LNAs', function () {
    $employee = recommendationEmployee();
    reviewedRecommendation($employee, 'Previous Course', now()->subDays(2));
    $latest = reviewedRecommendation($employee, 'Current Course', now()->subDay());

    $this->actingAs($employee)->get('/employee/recommendations')
        ->assertOk()->assertInertia(fn ($page) => $page
        ->has('recommendations', 1)
        ->where('recommendations.0.lna_id', $latest->id)
        ->where('recommendations.0.predictive_training_recommendation', 'Current Course')
        ->where('recommendations.0.training_need_probability', 0.82));

    $this->get('/employee/training-applications')->assertOk()
        ->assertInertia(fn ($page) => $page->has('recommendations', 2));
});

test('a newer review with minimal training need does not revive an older training recommendation', function () {
    $employee = recommendationEmployee();
    reviewedRecommendation($employee, 'Old Course', now()->subDays(2));
    reviewedRecommendation($employee, 'Advanced assessment', now()->subDay(), 4);

    $this->actingAs($employee)->get('/employee/recommendations')->assertOk()
        ->assertInertia(fn ($page) => $page->has('recommendations', 0));
    $this->get('/employee')->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('recommendations', 0)
            ->where('stats.recommendedTrainings', 0));
});

test('a pending assessment does not replace the latest reviewed recommendation', function () {
    $employee = recommendationEmployee();
    $reviewed = reviewedRecommendation($employee, 'Reviewed Course', now()->subDay());
    $pending = reviewedRecommendation($employee, 'Pending Course', now());
    $pending->update(['status' => 'submitted', 'reviewed_at' => null, 'analytics_generated_at' => null]);

    $items = app(EmployeeTrainingRecommendations::class)->forLatestReview(
        LearningNeedsAnalysis::query()->where('user_id', $employee->id)->get(), collect(),
    );

    expect($items)->toHaveCount(1)
        ->and($items->first()['lna_id'])->toBe($reviewed->id);
});

test('another LNAs matching course does not block a new application and duplicates for the same LNA are blocked', function () {
    $employee = recommendationEmployee();
    $old = reviewedRecommendation($employee, 'Technical Writing Course', now()->subDays(2));
    $latest = reviewedRecommendation($employee, 'Technical Writing Course', now()->subDay());
    TrainingApplication::query()->create([
        'user_id' => $employee->id,
        'learning_needs_analysis_id' => $old->id,
        'training_title' => 'Technical Writing Course',
        'training_type' => 'In-house',
        'status' => 'applied',
        'secretariat_status' => 'pending',
    ]);

    $this->actingAs($employee)->get('/employee/recommendations')->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('recommendations.0.has_application', false)
            ->where('recommendations.0.application_status', 'Available'));
    $this->post('/employee/training-applications', ['lna_id' => $latest->id])
        ->assertRedirect()->assertSessionHasNoErrors();
    $this->assertDatabaseHas('training_applications', [
        'learning_needs_analysis_id' => $latest->id,
        'training_title' => 'Technical Writing Course',
    ]);
    $this->post('/employee/training-applications', ['lna_id' => $latest->id])
        ->assertSessionHasErrors('lna_id');
    expect(TrainingApplication::query()->count())->toBe(2);
});

test('the percentage and displayed skills only belong to the selected course', function () {
    $employee = recommendationEmployee();
    $entry = reviewedRecommendation($employee, 'Technical Writing Course', now());
    $entry->update([
        'training_need_probability' => 0.99,
        'skill_assessments' => ['Technical Writing' => '1', 'Teamwork' => '1'],
        'supervisor_skill_assessments' => ['Technical Writing' => '1', 'Teamwork' => '1'],
    ]);
    $entry->update(['competency_assessment' => CompetencyScale::assess($entry)]);
    $entry->recommendations()->create([
        'rank' => 2,
        'competency_name' => 'Teamwork',
        'probability' => 0.99,
        'priority' => 'high',
        'training_title' => 'Teamwork Course',
        'training_type' => 'In-house',
        'recommendation_text' => 'Develop teamwork.',
    ]);

    $result = app(LnaAnalyticsService::class)->recommendation($entry);

    expect($result['predictive_training_recommendation'])->toBe('Technical Writing Course')
        ->and($result['training_need_probability'])->toBe(0.82)
        ->and($result['prescriptive_skills_gap'])->toBe('Technical Writing')
        ->and($result['competency_assessment']['rated_skills'])->toBe(1);
});

test('the workbook form accepts zero and decimal ratings without generating analytics before review', function () {
    $employee = recommendationEmployee();
    $this->actingAs($employee)->post('/employee/learning-needs-analysis', [
        'workbook_form' => true,
        'core_functions' => array_fill(0, 6, 'Prepare office reports.'),
        'support_functions' => array_fill(0, 4, 'Maintain records.'),
        'skill_assessments' => ['Technical Writing' => '0', 'Communication Skills' => '2.5', 'Negotiation Skills' => 'N/A'],
        'preferred_learning_methods' => ['Mentorship/Coaching'],
        'assessment_methods' => ['Employee Self-Assessment'],
        'employee_signature' => $employee->name,
    ])->assertRedirect()->assertSessionHasNoErrors();

    $entry = LearningNeedsAnalysis::query()->sole();
    expect($entry->status)->toBe('submitted')
        ->and($entry->skill_assessments['Technical Writing'])->toBe('0')
        ->and($entry->skill_assessments['Communication Skills'])->toBe('2.5')
        ->and($entry->priority_level)->toBe('high')
        ->and($entry->analytics_generated_at)->toBeNull();
    $this->get('/employee/recommendations')->assertOk()
        ->assertInertia(fn ($page) => $page->has('recommendations', 0));
});
