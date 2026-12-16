<?php

namespace Database\Seeders;

use App\Models\EmployeePerformanceRecord;
use App\Models\EmployeeRecord;
use App\Models\LearningActionPlan;
use App\Models\LearningDevelopmentPlan;
use App\Models\LearningNeedsAnalysis;
use App\Models\TrainingApplication;
use App\Models\TrainingProgram;
use App\Models\User;
use App\Services\CompetencyScale;
use App\Services\LnaAnalyticsService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DemoPortalSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])
            && ! filter_var(env('LNA_DEMO_MODE', false), FILTER_VALIDATE_BOOLEAN)) {
            return;
        }

        DB::transaction(function (): void {
            $supervisor = User::query()->where('email', 'supervisor@smartld.test')->firstOrFail();
            $secretariat = User::query()->where('email', 'secretariat@smartld.test')->firstOrFail();
            $hrdc = User::query()->where('email', 'hrdc@smartld.test')->firstOrFail();
            $employee = User::query()->where('email', 'employee@smartld.test')->firstOrFail();
            $programs = $this->programs($secretariat);
            $analytics = app(LnaAnalyticsService::class);

            // Stable identifiers and create-only records preserve changes made during demos.
            foreach ([
                ['Ana', 'Dela Cruz', 'Administrative Aide', 1.5, 'submitted'],
                ['Marco', 'Santos', 'Administrative Assistant', 2.5, 'returned'],
                ['Bea', 'Reyes', 'Records Officer', 0, 'reviewed'],
                ['Carlo', 'Garcia', 'Administrative Aide', 2, 'pending'],
                ['Elena', 'Mendoza', 'Records Officer', 1, 'application-returned'],
                ['Paolo', 'Ramos', 'Administrative Assistant', 2.75, 'processed'],
                ['Leah', 'Torres', 'Administrative Officer', 1.75, 'plan-pending'],
                ['Diego', 'Aquino', 'Administrative Assistant', 2.25, 'under-review'],
                ['Isabel', 'Flores', 'Administrative Officer', 1.5, 'ongoing'],
                ['Nico', 'Villanueva', 'Records Officer', 2.5, 'disapproved'],
                ['Sofia', 'Castillo', 'Administrative Aide', 1.25, 'lap-pending'],
                ['Miguel', 'Navarro', 'Administrative Assistant', 2.5, 'lap-received'],
            ] as $index => [$first, $last, $position, $score, $stage]) {
                $number = $index + 1;
                $user = $this->employee($number, $first, $last, $position, $supervisor);
                $this->scenario($user, 'Workflow '.$number, $score, $stage, $programs, $supervisor, $secretariat, $hrdc, $analytics);
            }

            // All four rubric bands can be explored using the standard employee login.
            foreach (['Advanced' => 4, 'Intermediate' => 3.5, 'Basic' => 2.5, 'Not Demonstrated' => 1.5] as $label => $score) {
                $this->scenario($employee, $label.' competency', $score, 'reviewed', $programs, $supervisor, $secretariat, $hrdc, $analytics);
            }

            $this->scenario($employee, 'Ongoing workplace coaching', 2.25, 'ongoing', $programs, $supervisor, $secretariat, $hrdc, $analytics);
            $this->scenario($employee, 'Completed workplace application', 1.75, 'lap-returned', $programs, $supervisor, $secretariat, $hrdc, $analytics);

            foreach ([
                [13, 'Start', 'Start here - supervisor review', 1.5, 'submitted'],
                [14, 'AI Result', 'AI result ready - apply for training', 1.5, 'reviewed'],
                [15, 'HRDC', 'HRDC approval ready', 2.5, 'plan-pending'],
                [16, 'Completed', 'Training completed - submit LAP', 1.5, 'completed'],
                [17, 'Advanced', 'Advanced competency - no immediate training', 4, 'reviewed'],
                [18, 'Ongoing', 'Approved training - monitor progress', 2.5, 'ongoing'],
            ] as [$number, $name, $label, $score, $stage]) {
                $user = $this->employee($number, 'Walkthrough', $name, 'Administrative Assistant', $supervisor);
                $this->scenario($user, 'Walkthrough: '.$label, $score, $stage, $programs, $supervisor, $secretariat, $hrdc, $analytics);
            }
        });
    }

    private function employee(int $number, string $first, string $last, string $position, User $supervisor): User
    {
        $employeeId = sprintf('DEMO-%03d', $number);
        $user = User::query()->firstOrCreate(
            ['email' => sprintf('demo%02d@smartld.test', $number)],
            [
                'name' => $first.' '.$last,
                'employee_id' => $employeeId,
                'office' => 'Operations',
                'password' => Hash::make('password'),
            ],
        );

        if ($user->wasRecentlyCreated) {
            $user->forceFill(['email_verified_at' => now()])->save();
            $user->syncRoles(['employee']);
        }

        EmployeeRecord::query()->firstOrCreate(['employee_id' => $employeeId], [
            'first_name' => $first,
            'last_name' => $last,
            'email' => $user->email,
            'office' => 'Operations',
            'supervisor_employee_id' => $supervisor->employee_id,
            'position' => $position,
            'education_level' => "Bachelor's Degree",
            'role_family' => 'administration',
            'seniority_level' => str_contains($position, 'Officer') ? 2 : 1,
            'hire_date' => now()->subYears(3 + $number % 8)->startOfYear()->toDateString(),
            'employment_status' => 'Permanent',
            'source' => 'Synthetic demo',
            'last_imported_at' => now(),
        ]);

        foreach (range(now()->year - 4, now()->year) as $year) {
            EmployeePerformanceRecord::query()->firstOrCreate(
                ['employee_id' => $employeeId, 'review_year' => $year],
                ['ipcr_rating' => 3 + (($number + $year) % 16) / 10, 'source' => 'Synthetic demo'],
            );
        }

        return $user;
    }

    /** @return array<string, TrainingProgram> */
    private function programs(User $secretariat): array
    {
        $programs = [];
        foreach (['upcoming' => 45, 'ongoing' => -1, 'completed' => -30] as $key => $days) {
            $start = now()->addDays($days)->startOfDay();
            $programs[$key] = TrainingProgram::query()->firstOrCreate(
                ['title' => 'Demo: Technical Writing Workshop ('.ucfirst($key).')'],
                [
                    'category' => 'Communication and Technical Writing',
                    'description' => 'Synthetic demonstration of clear correspondence, report preparation, and presentation skills.',
                    'provider' => 'HRDC Learning and Development Unit',
                    'training_type' => 'In-house',
                    'delivery_mode' => 'Face-to-face',
                    'venue' => 'Provincial Training Room',
                    'start_date' => $start->toDateString(),
                    'end_date' => $start->copy()->addDays($key === 'ongoing' ? 2 : 1)->toDateString(),
                    'slots' => 30,
                    'status' => 'published',
                    'created_by' => $secretariat->id,
                ],
            );
        }

        return $programs;
    }

    /** @param array<string, TrainingProgram> $programs */
    private function scenario(User $user, string $label, float $score, string $stage, array $programs, User $supervisor, User $secretariat, User $hrdc, LnaAnalyticsService $analytics): void
    {
        $status = in_array($stage, ['submitted', 'returned'], true) ? $stage : 'reviewed';
        $ratings = [
            'Technical Writing' => (string) $score,
            'Communication Skills' => (string) min(4, $score + 0.25),
            'Presentation Skills' => (string) min(4, $score + 0.5),
            'Negotiation Skills' => 'N/A',
            'Teamwork' => (string) max(3, $score),
        ];
        $entry = LearningNeedsAnalysis::query()->firstOrCreate(
            ['user_id' => $user->id, 'focus_area' => 'Demo: '.$label],
            [
                'employee_id' => $user->employee_id,
                'ipcr_rating' => '3.50',
                'core_functions' => [
                    'Prepare office correspondence and reports',
                    'Maintain administrative records',
                    'Coordinate requests across work units',
                    'Document service transactions',
                    'Support office activities',
                    'Prepare updates for supervisors',
                ],
                'support_functions' => [
                    'Organize reference materials',
                    'Use digital tools for routine work',
                    'Assist colleagues with information requests',
                    'Follow records management procedures',
                ],
                'skill_assessments' => $ratings,
                'preferred_learning_methods' => ['Workshops/Seminars/Trainings', 'Mentorship/Coaching'],
                'assessment_methods' => ['Employee Self-Assessment'],
                'employee_signature' => $user->name,
                'competency_gap' => $score < 3
                    ? 'Synthetic assessment: improve technical writing, communication, and presentation skills.'
                    : 'Synthetic assessment: maintain demonstrated communication and technical writing competency.',
                'proposed_intervention' => $score < 3
                    ? 'Technical writing workshop followed by guided workplace application.'
                    : 'Periodic coaching and knowledge sharing to sustain competency.',
                'priority_level' => CompetencyScale::classify($score)['priority'],
                'status' => $status,
                'submitted_on' => now()->subDays(60)->toDateString(),
                'reviewed_by' => $status === 'submitted' ? null : $supervisor->id,
                'reviewed_at' => $status === 'submitted' ? null : now()->subDays(55),
                'review_remarks' => $status === 'returned'
                    ? 'Please describe a recent work output that supports each competency rating.'
                    : ($status === 'reviewed' ? 'Synthetic demo: competency ratings confirmed through work output review.' : null),
                'supervisor_skill_assessments' => $status === 'reviewed' ? $ratings : null,
                'supervisor_assessment_methods' => $status === 'reviewed' ? ['Performance Review', 'Observation'] : null,
                'supervisor_signature' => $status === 'reviewed' ? $supervisor->name : null,
                'supervisor_signed_on' => $status === 'reviewed' ? now()->subDays(55)->toDateString() : null,
            ],
        );

        if (! $entry->wasRecentlyCreated || $status !== 'reviewed') {
            return;
        }

        $result = $analytics->generate($entry);
        $recommendations = $result['recommendations'];
        unset($result['recommendations']);
        $entry->fill($result);
        $entry->analytics_generated_at = now();
        $entry->save();
        $entry->recommendations()->createMany($recommendations);

        if ($stage === 'reviewed') {
            return;
        }

        $completed = $stage === 'completed' || str_starts_with($stage, 'lap-');
        $program = $programs[$completed ? 'completed' : ($stage === 'ongoing' ? 'ongoing' : 'upcoming')];
        $processed = ! in_array($stage, ['pending', 'application-returned'], true);
        $application = TrainingApplication::query()->create([
            'user_id' => $user->id,
            'learning_needs_analysis_id' => $entry->id,
            'employee_id' => $user->employee_id,
            'training_program_id' => $stage === 'application-returned' ? null : $program->id,
            'training_title' => $program->title,
            'training_type' => $program->training_type,
            'delivery_mode' => $stage === 'application-returned' ? null : $program->delivery_mode,
            'provider' => $stage === 'application-returned' ? null : $program->provider,
            'venue' => $stage === 'application-returned' ? null : $program->venue,
            'office' => 'Operations',
            'start_date' => $stage === 'application-returned' ? null : $program->start_date,
            'end_date' => $stage === 'application-returned' ? null : $program->end_date,
            'status' => $completed ? 'completed' : match ($stage) {
                'ongoing' => 'ongoing',
                'disapproved' => 'rejected',
                default => 'applied',
            },
            'secretariat_status' => $processed ? 'processed' : ($stage === 'pending' ? 'pending' : 'returned'),
            'process_remarks' => $stage === 'application-returned'
                ? 'Please clarify the proposed learning objectives before resubmission.'
                : ($processed ? 'Synthetic demo: requirements checked and application processed.' : null),
            'processed_by' => $stage === 'pending' ? null : $secretariat->id,
            'processed_at' => $stage === 'pending' ? null : now()->subDays(52),
            'progress_percent' => $completed ? 100 : ($stage === 'ongoing' ? 50 : 0),
            'is_attended' => $completed,
            'completed_on' => $completed ? $program->end_date : null,
        ]);

        if (! $processed || $stage === 'processed') {
            return;
        }

        $decision = $completed || $stage === 'ongoing' ? 'approved' : match ($stage) {
            'disapproved' => 'disapproved',
            'under-review' => 'under-review',
            default => 'pending',
        };
        $decided = in_array($decision, ['approved', 'disapproved'], true);
        $plan = LearningDevelopmentPlan::query()->create([
            'submitted_by' => $secretariat->id,
            'training_application_id' => $application->id,
            'title' => 'Demo: '.$user->name.' - '.$label,
            'planning_year' => (string) $program->start_date->year,
            'objectives' => 'Improve clear correspondence and report preparation, then apply learning to routine office outputs.',
            'priority_programs' => $program->title,
            'budget_notes' => 'Synthetic demo allocation: PHP 5,000 per participant, subject to applicable approval.',
            'status' => 'submitted',
            'review_status' => $decision,
            'submitted_at' => now()->subDays(50),
            'reviewed_by' => $decision === 'pending' ? null : $hrdc->id,
            'reviewed_at' => $decision === 'pending' ? null : now()->subDays(48),
            'review_remarks' => $decision === 'disapproved'
                ? 'Synthetic demo: defer this proposal until the work schedule and budget are revised.'
                : ($decided ? 'Synthetic demo: approved based on the reviewed competency gap.' : null),
        ]);
        $plan->programs()->create([
            'title' => $program->title,
            'status' => $decided ? $decision : 'pending',
            'reviewed_by' => $decided ? $hrdc->id : null,
            'reviewed_at' => $decided ? now()->subDays(48) : null,
            'review_remarks' => $plan->review_remarks,
        ]);

        if (str_starts_with($stage, 'lap-')) {
            $receipt = substr($stage, 4);
            LearningActionPlan::query()->create([
                'user_id' => $user->id,
                'training_application_id' => $application->id,
                'employee_id' => $user->employee_id,
                'training_title' => $program->title,
                'implementation_summary' => 'Synthetic demo: apply the report-writing checklist to three office reports within 30 days and request supervisor feedback.',
                'learning_outcomes' => 'Use a clear report structure, proofread correspondence, and present concise recommendations supported by records.',
                'status' => 'submitted',
                'receipt_status' => $receipt,
                'receipt_remarks' => match ($receipt) {
                    'received' => 'Synthetic demo: workplace application plan received and recorded.',
                    'returned' => 'Add the target implementation date and the supervisor who will review your outputs.',
                    default => null,
                },
                'submitted_on' => now()->subDays(20)->toDateString(),
                'received_by' => $receipt === 'pending' ? null : $secretariat->id,
                'received_at' => $receipt === 'pending' ? null : now()->subDays(18),
            ]);
        }
    }
}
