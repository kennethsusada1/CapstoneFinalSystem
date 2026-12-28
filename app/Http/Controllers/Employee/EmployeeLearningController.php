<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\LearningActionPlan;
use App\Models\LearningNeedsAnalysis;
use App\Models\TrainingApplication;
use App\Models\TrainingAttendanceSubmission;
use App\Models\TrainingProgram;
use App\Models\User;
use App\Rules\CompetencyRating;
use App\Services\CompetencyScale;
use App\Services\EmployeeTrainingRecommendations;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeLearningController extends Controller
{
    /**
     * @param  Collection<int, LearningNeedsAnalysis>  $entries
     * @return Collection<int, array<string, mixed>>
     */
    protected function recommendationsFor(Collection $entries, Collection $trainings): Collection
    {
        return app(EmployeeTrainingRecommendations::class)->forEntries($entries, $trainings);
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $recommendations
     * @param  Collection<int, TrainingApplication>  $trainings
     * @param  Collection<int, LearningActionPlan>  $lapEntries
     * @return Collection<int, array<string, string>>
     */
    protected function employeeNotifications(Collection $recommendations, Collection $trainings, Collection $lapEntries): Collection
    {
        $notifications = collect();
        $availableRecommendationCount = 0;

        foreach ($recommendations as $recommendation) {
            $matchedTraining = $trainings->firstWhere('id', $recommendation['application_id']);

            if (! $matchedTraining) {
                $availableRecommendationCount++;

                continue;
            }

            if ($matchedTraining->secretariat_status === 'returned') {
                $notifications->push([
                    'title' => 'Training Application Returned',
                    'message' => $matchedTraining->process_remarks ?: "Your application for {$matchedTraining->training_title} was returned. Review the remarks, then submit it again from this recommendation.",
                    'type' => 'warning',
                ]);

                continue;
            }

            if ($matchedTraining->status === 'applied') {
                $notifications->push([
                    'title' => 'Training Application Submitted',
                    'message' => "Your application for {$matchedTraining->training_title} has been recorded. Monitor the recommendation status and prepare once scheduled.",
                    'type' => 'info',
                ]);
            }

            if ($matchedTraining->status === 'ongoing') {
                $notifications->push([
                    'title' => 'Undergo Training Notice',
                    'message' => "Proceed with {$matchedTraining->training_title} and complete all required learning activities.",
                    'type' => 'notice',
                ]);
            }
        }

        if ($availableRecommendationCount > 0) {
            $trainingLabel = $availableRecommendationCount === 1 ? 'training recommendation is' : 'training recommendations are';

            $notifications->push([
                'title' => 'Training Recommendations Available',
                'message' => "{$availableRecommendationCount} {$trainingLabel} ready from your reviewed LNA assessments. Open an assessment recommendation to apply.",
                'type' => 'action',
            ]);
        }

        $trainingsNeedingLap = $trainings->filter(fn (TrainingApplication $training): bool => ($training->status === 'completed' || $training->is_attended)
            && ! $lapEntries->contains(fn (LearningActionPlan $lap): bool => $lap->training_title === $training->training_title));

        if ($trainingsNeedingLap->isNotEmpty()) {
            $trainingCount = $trainingsNeedingLap->count();
            $trainingLabel = $trainingCount === 1 ? 'completed training needs' : 'completed trainings need';

            $notifications->push([
                'title' => 'Learning Action Plan Required',
                'message' => "{$trainingCount} {$trainingLabel} a Learning Action Plan. Submit one for each training you completed.",
                'type' => 'warning',
            ]);
        }

        return $notifications->unique('message')->values();
    }

    public function trainings(Request $request): Response
    {
        $user = $request->user();
        $trainings = TrainingApplication::query()
            ->where('user_id', $user->id)
            ->latest()
            ->get();
        $lnaEntries = LearningNeedsAnalysis::query()
            ->where('user_id', $user->id)
            ->with('recommendations')
            ->latest()
            ->get();
        $lapEntries = LearningActionPlan::query()
            ->where('user_id', $user->id)
            ->latest()
            ->get();
        $recommendations = $this->recommendationsFor($lnaEntries, $trainings);

        return Inertia::render('Employee/MyTrainings/Index', [
            'recommendations' => app(EmployeeTrainingRecommendations::class)->forLatestReview($lnaEntries, $trainings),
            'notifications' => $this->employeeNotifications($recommendations, $trainings, $lapEntries),
            'programs' => TrainingProgram::query()->openForEnrollment()
                ->withCount(['applications as claimed_slots' => fn ($query) => $query->where('status', '!=', 'rejected')])
                ->orderBy('start_date')->get()
                ->filter(fn (TrainingProgram $program): bool => $program->claimed_slots < $program->slots)
                ->map(fn (TrainingProgram $program): array => [
                    'id' => $program->id,
                    'title' => $program->title,
                    'category' => $program->category,
                    'provider' => $program->provider,
                    'delivery_mode' => $program->delivery_mode,
                    'venue' => $program->venue,
                    'start_date' => $program->start_date?->toDateString(),
                    'end_date' => $program->end_date?->toDateString(),
                    'remaining_slots' => max(0, $program->slots - $program->claimed_slots),
                ])->values(),
        ]);
    }

    public function applications(Request $request): Response
    {
        $user = $request->user();
        $trainings = TrainingApplication::query()
            ->where('user_id', $user->id)
            ->latest()
            ->get();
        $recommendations = $this->recommendationsFor(
            LearningNeedsAnalysis::query()
                ->where('user_id', $user->id)
                ->with('recommendations')
                ->latest()
                ->get(),
            $trainings,
        );
        $availableRecommendations = $recommendations->where('has_application', false)->values();

        return Inertia::render('Employee/TrainingApplications/Index', [
            'employeeProfile' => [
                'name' => $user->name,
                'employee_id' => $user->employee_id,
                'office' => $user->office ?: $user->employeeRecord?->office,
                'position' => $user->employeeRecord?->position,
                'education_level' => $user->employeeRecord?->education_level,
            ],
            'trainings' => $trainings
                ->map(fn (TrainingApplication $item) => [
                    'id' => $item->id,
                    'training_title' => $item->training_title,
                    'training_type' => $item->training_type,
                    'delivery_mode' => $item->delivery_mode,
                    'provider' => $item->provider,
                    'venue' => $item->venue,
                    'office' => $item->office,
                    'start_date' => $item->start_date?->toDateString(),
                    'end_date' => $item->end_date?->toDateString(),
                    'progress_percent' => $item->progress_percent,
                    'status' => $item->status,
                    'secretariat_status' => $item->secretariat_status,
                    'is_attended' => $item->is_attended,
                    'request_details' => $item->request_details,
                ]),
            'recommendations' => $availableRecommendations,
            'selectedLnaId' => $availableRecommendations->contains('lna_id', $request->integer('lna_id'))
                ? (string) $request->integer('lna_id') : '',
        ]);
    }

    public function showApplication(Request $request, TrainingApplication $trainingApplication): Response
    {
        abort_unless($trainingApplication->user_id === $request->user()->id, 404);
        $trainingApplication->loadMissing('attendanceSubmissions');

        return Inertia::render('Employee/MyTrainings/Show', [
            'training' => [
                'id' => $trainingApplication->id,
                'training_title' => $trainingApplication->training_title,
                'training_type' => $trainingApplication->training_type,
                'delivery_mode' => $trainingApplication->delivery_mode,
                'provider' => $trainingApplication->provider,
                'venue' => $trainingApplication->venue,
                'office' => $trainingApplication->office,
                'start_date' => $trainingApplication->start_date?->toDateString(),
                'end_date' => $trainingApplication->end_date?->toDateString(),
                'progress_percent' => $trainingApplication->progress_percent,
                'status' => $trainingApplication->status,
                'secretariat_status' => $trainingApplication->secretariat_status,
                'process_remarks' => $trainingApplication->process_remarks,
                'processed_at' => $trainingApplication->processed_at?->toDateTimeString(),
                'is_attended' => $trainingApplication->is_attended,
                'attendance_confirmed_at' => $trainingApplication->attendance_confirmed_at?->toDateTimeString(),
                'attendance_submissions' => $trainingApplication->attendanceSubmissions->sortBy('attendance_date')->map(fn (TrainingAttendanceSubmission $submission) => [
                    'id' => $submission->id,
                    'attendance_date' => $submission->attendance_date->toDateString(),
                    'confirmed_at' => $submission->confirmed_at?->toDateTimeString(),
                    'proof_url' => "/training-attendance/proof/{$submission->id}",
                ])->values(),
                'completed_on' => $trainingApplication->completed_on?->toDateString(),
                'request_details' => $trainingApplication->request_details,
            ],
        ]);
    }

    public function storeTraining(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'lna_id' => ['required', 'integer'],
        ]);

        $user = $request->user();
        $user->loadMissing('employeeRecord');
        $resubmitted = DB::transaction(function () use ($user, $validated): bool {
            // Keep one application per reviewed LNA, including concurrent submissions.
            User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $entries = LearningNeedsAnalysis::query()->where('user_id', $user->id)->with('recommendations')->get();
            $trainings = TrainingApplication::query()->where('user_id', $user->id)->latest()->lockForUpdate()->get();
            $service = app(EmployeeTrainingRecommendations::class);
            $recommendation = $service->forEntries($entries, $trainings)
                ->first(fn (array $item): bool => in_array((int) $validated['lna_id'], $item['source_lna_ids'], true));

            if ($recommendation === null) {
                throw ValidationException::withMessages([
                    'lna_id' => 'Select a reviewed LNA with an actionable training recommendation.',
                ]);
            }

            if ($recommendation['has_application']) {
                throw ValidationException::withMessages([
                    'lna_id' => 'An application already exists for this reviewed LNA. Open the existing record to track its progress.',
                ]);
            }

            $existingApplication = $service->matchingApplications($recommendation, $trainings)->first();
            if ($existingApplication !== null && $existingApplication->learningDevelopmentPlan()->exists()) {
                throw ValidationException::withMessages([
                    'lna_id' => 'This application already has an L&D Plan and cannot be resubmitted.',
                ]);
            }

            $applicationFields = [
                'user_id' => $user->id,
                'learning_needs_analysis_id' => $recommendation['lna_id'],
                'employee_id' => $user->employee_id,
                'training_title' => $recommendation['predictive_training_recommendation'],
                'training_type' => in_array($recommendation['training_type'] ?? null, ['Invitational', 'In-house'], true)
                    ? $recommendation['training_type']
                    : 'In-house',
                'delivery_mode' => null,
                'provider' => null,
                'venue' => null,
                'office' => $user->office ?: $user->employeeRecord?->office,
                'start_date' => null,
                'end_date' => null,
                'progress_percent' => 0,
                'status' => 'applied',
                'secretariat_status' => 'pending',
                'is_attended' => false,
                'completed_on' => null,
                'process_remarks' => null,
                'processed_by' => null,
                'processed_at' => null,
                'training_program_id' => null,
            ];

            if ($existingApplication !== null) {
                $existingApplication->update($applicationFields);
            } else {
                TrainingApplication::query()->create($applicationFields);
            }

            return $existingApplication !== null;
        });

        return back()->with('success', $resubmitted
            ? 'Returned training application resubmitted to the Secretariat.'
            : 'Training application submitted to the Secretariat for processing.');
    }

    public function storeInvitationalTraining(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'training_application_id' => ['nullable', 'integer'],
            'position_title' => ['nullable', 'string', 'max:255'],
            'designation' => ['nullable', 'string', 'max:255'],
            'educational_background' => ['nullable', 'string', 'max:255'],
            'current_function' => ['required', 'string', 'max:5000'],
            'training_title' => ['required', 'string', 'max:255'],
            'venue' => ['required', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'provider' => ['required', 'string', 'max:255'],
            'training_relevance' => ['required', 'string', 'max:5000'],
            'recent_training_title' => ['nullable', 'string', 'max:255'],
            'recent_training_date_venue' => ['nullable', 'string', 'max:255'],
            'lap_submission_date' => ['nullable', 'date'],
            'lap_implementation_timeline' => ['nullable', 'string', 'max:255'],
            'request_purpose' => ['required', 'array', 'min:1'],
            'request_purpose.*' => ['in:rlcd_compliance,licensing_accreditation,cpd,official_time,others'],
            'request_purpose_other' => ['nullable', 'string', 'max:500'],
            'registration_fee' => ['nullable', 'numeric', 'min:0'],
            'registration_details' => ['nullable', 'string', 'max:1000'],
            'transportation_cost' => ['nullable', 'numeric', 'min:0'],
            'transportation_mode' => ['nullable', 'string', 'max:255'],
            'accommodation_cost' => ['nullable', 'numeric', 'min:0'],
            'number_of_days' => ['nullable', 'integer', 'min:0'],
            'food_cost' => ['nullable', 'numeric', 'min:0'],
            'number_of_meals' => ['nullable', 'integer', 'min:0'],
            'materials_cost' => ['nullable', 'numeric', 'min:0'],
            'cost_details' => ['nullable', 'string', 'max:2000'],
            'total_cost' => ['nullable', 'numeric', 'min:0'],
        ]);

        $user = $request->user();
        $user->loadMissing('employeeRecord');
        $requestDetails = $validated;
        unset($requestDetails['training_application_id']);
        $applicationFields = [
            'user_id' => $user->id,
            'employee_id' => $user->employee_id,
            'training_title' => $validated['training_title'],
            'training_type' => 'Invitational',
            'provider' => $validated['provider'],
            'venue' => $validated['venue'],
            'office' => $user->office ?: $user->employeeRecord?->office,
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'] ?? $validated['start_date'],
            'progress_percent' => 0,
            'status' => 'applied',
            'secretariat_status' => 'pending',
            'request_details' => $requestDetails + [
                'employee_name' => $user->name,
                'department_office' => $user->office ?: $user->employeeRecord?->office,
                'division' => null,
            ],
        ];

        if (filled($validated['training_application_id'] ?? null)) {
            $application = TrainingApplication::query()
                ->whereKey($validated['training_application_id'])
                ->where('user_id', $user->id)
                ->where('training_type', 'Invitational')
                ->where('secretariat_status', 'returned')
                ->firstOrFail();

            if ($application->learningDevelopmentPlan()->exists()) {
                throw ValidationException::withMessages([
                    'training_application_id' => 'This application already has an L&D Plan and cannot be resubmitted.',
                ]);
            }

            $application->update([
                ...$applicationFields,
                'status' => 'applied',
                'secretariat_status' => 'pending',
                'process_remarks' => null,
                'processed_by' => null,
                'processed_at' => null,
            ]);
        } else {
            TrainingApplication::query()->create($applicationFields);
        }

        return back()->with('success', filled($validated['training_application_id'] ?? null)
            ? 'Returned invitational training request resubmitted to the Secretariat.'
            : 'Invitational training request submitted to the Secretariat.');
    }

    public function trainingAttendance(Request $request): Response
    {
        $applications = TrainingApplication::query()
            ->where('user_id', $request->user()->id)
            ->whereIn('status', ['ongoing', 'completed'])
            ->with('attendanceSubmissions')
            ->latest()
            ->get();

        return Inertia::render('Employee/TrainingAttendance/Index', [
            'trainings' => $applications->map(fn (TrainingApplication $application) => [
                'id' => $application->id,
                'training_title' => $application->training_title,
                'training_type' => $application->training_type,
                'provider' => $application->provider,
                'venue' => $application->venue,
                'start_date' => $application->start_date?->toDateString(),
                'end_date' => $application->end_date?->toDateString(),
                'status' => $application->status,
                'attendance_submissions' => $application->attendanceSubmissions
                    ->sortBy('attendance_date')
                    ->map(fn (TrainingAttendanceSubmission $submission) => [
                        'id' => $submission->id,
                        'attendance_date' => $submission->attendance_date->toDateString(),
                        'submitted_at' => $submission->submitted_at?->toDateTimeString(),
                        'confirmed_at' => $submission->confirmed_at?->toDateTimeString(),
                        'proof_url' => "/training-attendance/proof/{$submission->id}",
                    ])->values(),
            ])->values(),
        ]);
    }

    public function submitTrainingAttendance(Request $request, TrainingApplication $trainingApplication): RedirectResponse
    {
        abort_unless($trainingApplication->user_id === $request->user()->id, 404);
        abort_unless(in_array($trainingApplication->status, ['ongoing', 'completed'], true), 404);

        $validated = $request->validate([
            'attendance_date' => ['required', 'date', 'before_or_equal:today'],
            'proof' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $attendanceDate = Carbon::parse($validated['attendance_date'])->toDateString();
        if ($trainingApplication->start_date && $attendanceDate < $trainingApplication->start_date->toDateString()) {
            return back()->withErrors(['attendance_date' => 'The proof date must be on or after this training start date.']);
        }
        if ($trainingApplication->end_date && $attendanceDate > $trainingApplication->end_date->toDateString()) {
            return back()->withErrors(['attendance_date' => 'The proof date must be on or before this training end date.']);
        }

        $submission = $trainingApplication->attendanceSubmissions()
            ->whereDate('attendance_date', $attendanceDate)
            ->first();
        if ($submission?->confirmed_at) {
            return back()->withErrors(['attendance_date' => 'Secretariat already confirmed attendance for this date.']);
        }

        $path = $validated['proof']->store('training-attendance', 'local');
        $oldPath = $submission?->proof_path;
        $trainingApplication->attendanceSubmissions()->updateOrCreate(
            ['attendance_date' => $attendanceDate],
            ['proof_path' => $path, 'submitted_at' => now(), 'confirmed_by' => null, 'confirmed_at' => null],
        );
        if ($oldPath) {
            Storage::disk('local')->delete($oldPath);
        }

        return back()->with('success', "Attendance proof for {$attendanceDate} submitted to the Secretariat.");
    }

    public function attendanceProof(Request $request, TrainingAttendanceSubmission $trainingAttendanceSubmission)
    {
        abort_unless(
            $trainingAttendanceSubmission->trainingApplication()->where('user_id', $request->user()->id)->exists()
                || $request->user()->hasRole('secretariat'),
            404,
        );
        abort_unless($trainingAttendanceSubmission->proof_path, 404);

        return Storage::disk('local')->response($trainingAttendanceSubmission->proof_path);
    }

    public function learningNeedsAnalysis(Request $request): Response
    {
        $user = $request->user();
        $user->loadMissing('employeeRecord');
        $entries = LearningNeedsAnalysis::query()
            ->where('user_id', $user->id)
            ->latest()
            ->get();

        return Inertia::render('Employee/LearningNeedsAnalysis/Index', [
            'employeeProfile' => [
                'name' => $user->name,
                'position' => $user->employeeRecord?->position,
                'department' => $user->office ?: $user->employeeRecord?->office,
                'employee_id' => $user->employee_id,
            ],
            'lnaEntries' => $entries
                ->map(fn (LearningNeedsAnalysis $item) => [
                    'id' => $item->id,
                    'ipcr_rating' => $item->ipcr_rating,
                    'core_functions' => $item->core_functions,
                    'support_functions' => $item->support_functions,
                    'skill_assessments' => $item->skill_assessments,
                    'preferred_learning_methods' => $item->preferred_learning_methods,
                    'preferred_learning_methods_other' => $item->preferred_learning_methods_other,
                    'assessment_methods' => $item->assessment_methods,
                    'employee_signature' => $item->employee_signature,
                    'competency_assessment' => $item->status === 'reviewed' ? ($item->competency_assessment ?? CompetencyScale::assess($item)) : null,
                    'status' => $item->status,
                    'submitted_on' => $item->submitted_on?->toDateString(),
                ]),
        ]);
    }

    public function learningActionPlan(Request $request): Response
    {
        $user = $request->user();
        $completedTrainings = TrainingApplication::query()
            ->where('user_id', $user->id)
            ->where(function ($query) {
                $query->where('status', 'completed')
                    ->orWhere('is_attended', true);
            })
            ->latest()
            ->get();

        return Inertia::render('Employee/LearningActionPlan/Index', [
            'lapEntries' => LearningActionPlan::query()
                ->where('user_id', $user->id)
                ->latest()
                ->get()
                ->map(fn (LearningActionPlan $item) => [
                    'id' => $item->id,
                    'training_application_id' => $item->training_application_id,
                    'training_title' => $item->training_title,
                    'implementation_summary' => $item->implementation_summary,
                    'learning_outcomes' => $item->learning_outcomes,
                    'status' => $item->status,
                    'submitted_on' => $item->submitted_on?->toDateString(),
                ]),
            'completedTrainings' => $completedTrainings->map(fn (TrainingApplication $item) => [
                'id' => $item->id,
                'training_title' => $item->training_title,
                'training_type' => $item->training_type,
                'completed_on' => $item->completed_on?->toDateString(),
            ])->values(),
        ]);
    }

    public function storeLna(Request $request): RedirectResponse
    {
        if ($request->boolean('workbook_form')) {
            $validated = $request->validate([
                'workbook_form' => ['required', 'boolean'],
                'ipcr_rating' => ['nullable', 'string', 'max:50'],
                'core_functions' => ['required', 'array', 'size:6'],
                'core_functions.*' => ['nullable', 'string', 'max:1000'],
                'support_functions' => ['required', 'array', 'size:4'],
                'support_functions.*' => ['nullable', 'string', 'max:1000'],
                'skill_assessments' => ['required', 'array', 'min:1'],
                'skill_assessments.*' => ['required', new CompetencyRating],
                'preferred_learning_methods' => ['required', 'array', 'min:1'],
                'preferred_learning_methods.*' => ['string', 'in:Mentorship/Coaching,Self-paced Learning,Workshops/Seminars/Trainings,Others'],
                'preferred_learning_methods_other' => ['nullable', 'string', 'max:255'],
                'assessment_methods' => ['required', 'array', 'min:1'],
                'assessment_methods.*' => ['string', 'in:Employee Self-Assessment,Questionnaire,Feedback,Observation,Reflection,Customer Feedback,Performance Review,Performance Evaluation (MPOR)'],
                'employee_signature' => ['nullable', 'string', 'max:255'],
            ]);

            $skills = collect($this->stringMap($validated['skill_assessments']));
            $gapSkills = $skills
                ->filter(fn (string $rating): bool => (CompetencyScale::classify($rating)['requires_training'] ?? false));
            $gaps = $gapSkills
                ->map(fn (string $rating, string $skill): string => "{$skill} (self-rating: {$rating})")
                ->values();
            $focusArea = $gapSkills->keys()->first() ?? 'Employee self-assessment';
            $competencyGap = $gaps->isEmpty()
                ? 'No immediate competency gap identified in the selected skills.'
                : 'Employee-identified development needs: '.$gaps->implode(', ').'.';
            $learningMethods = collect($this->stringList($validated['preferred_learning_methods']))
                ->map(fn (string $method): string => $method === 'Others'
                    ? ($validated['preferred_learning_methods_other'] ?? 'Other learning method')
                    : $method);
            $lowestRating = $skills->map(fn (string $rating): ?float => CompetencyScale::rating($rating))
                ->filter(fn (?float $rating): bool => $rating !== null)->min();
            $priority = CompetencyScale::classify($lowestRating)['priority'] ?? 'low';

            $user = $request->user();

            LearningNeedsAnalysis::query()->create([
                'user_id' => $user->id,
                'employee_id' => $user->employee_id,
                'ipcr_rating' => $validated['ipcr_rating'] ?? null,
                'core_functions' => $validated['core_functions'],
                'support_functions' => $validated['support_functions'],
                'skill_assessments' => $validated['skill_assessments'],
                'preferred_learning_methods' => $validated['preferred_learning_methods'],
                'preferred_learning_methods_other' => $validated['preferred_learning_methods_other'] ?? null,
                'assessment_methods' => $validated['assessment_methods'],
                'employee_signature' => $validated['employee_signature'] ?? null,
                'focus_area' => $focusArea,
                'competency_gap' => $competencyGap,
                'proposed_intervention' => $learningMethods->implode(', '),
                'priority_level' => $priority,
                'status' => 'submitted',
                'submitted_on' => now()->toDateString(),
            ]);

            return back()->with('success', 'LNA form submitted successfully. Your employee responses are now waiting for supervisor review.');
        }

        $validated = $request->validate([
            'focus_area' => ['required', 'string', 'max:255'],
            'competency_gap' => ['required', 'string'],
            'proposed_intervention' => ['required', 'string'],
            'priority_level' => ['required', 'string', 'in:low,medium,high'],
        ]);

        $user = $request->user();

        LearningNeedsAnalysis::query()->create([
            'user_id' => $user->id,
            'employee_id' => $user->employee_id,
            'focus_area' => $validated['focus_area'],
            'competency_gap' => $validated['competency_gap'],
            'proposed_intervention' => $validated['proposed_intervention'],
            'priority_level' => $validated['priority_level'],
            'status' => 'submitted',
            'submitted_on' => now()->toDateString(),
        ]);

        return back()->with('success', 'LNA assessment submitted successfully. It is now waiting for your supervisor evaluation.');
    }

    public function storeLap(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'training_application_id' => ['required', 'integer'],
            'training_title' => ['required', 'string', 'max:255'],
            'implementation_summary' => ['required', 'string'],
            'learning_outcomes' => ['nullable', 'string'],
            'status' => ['required', 'string', 'in:draft,submitted,completed'],
        ]);

        $user = $request->user();
        $eligibleTraining = TrainingApplication::query()
            ->whereKey($validated['training_application_id'])
            ->where('user_id', $user->id)
            ->where('training_title', $validated['training_title'])
            ->where(function ($query) {
                $query->where('status', 'completed')
                    ->orWhere('is_attended', true);
            })
            ->first();

        if (! $eligibleTraining) {
            return back()->withErrors([
                'training_title' => 'A LAP can only be submitted after the approved training has been attended or completed.',
            ]);
        }

        $hasExistingLap = LearningActionPlan::query()
            ->where('user_id', $user->id)
            ->where('training_application_id', $eligibleTraining->id)
            ->whereIn('status', ['submitted', 'completed'])
            ->exists();

        if ($hasExistingLap && in_array($validated['status'], ['submitted', 'completed'], true)) {
            return back()->withErrors([
                'training_title' => 'A submitted LAP already exists for this training activity.',
            ]);
        }

        LearningActionPlan::query()->create([
            'user_id' => $user->id,
            'training_application_id' => $eligibleTraining->id,
            'employee_id' => $user->employee_id,
            'training_title' => $validated['training_title'],
            'implementation_summary' => $validated['implementation_summary'],
            'learning_outcomes' => $validated['learning_outcomes'] ?? null,
            'status' => $validated['status'],
            'submitted_on' => in_array($validated['status'], ['submitted', 'completed'], true) ? now()->toDateString() : null,
        ]);

        return back()->with('success', 'Learning Action Plan saved successfully.');
    }

    public function history(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Employee/History/Index', [
            'history' => TrainingApplication::query()
                ->where('user_id', $user->id)
                ->where(function ($query) {
                    $query->where('is_attended', true)
                        ->orWhere('status', 'completed');
                })
                ->latest()
                ->get()
                ->map(fn (TrainingApplication $item) => [
                    'id' => $item->id,
                    'training_title' => $item->training_title,
                    'training_type' => $item->training_type,
                    'status' => $item->status,
                    'progress_percent' => $item->progress_percent,
                    'completed_on' => $item->completed_on?->toDateString(),
                ]),
        ]);
    }

    /** @return array<string, string> */
    private function stringMap(mixed $values): array
    {
        if (! is_array($values)) {
            return [];
        }

        $result = [];

        foreach ($values as $key => $value) {
            if (is_string($key) && (is_string($value) || is_int($value) || is_float($value))) {
                $result[$key] = (string) $value;
            }
        }

        return $result;
    }

    /** @return list<string> */
    private function stringList(mixed $values): array
    {
        if (! is_array($values)) {
            return [];
        }

        $result = [];

        foreach ($values as $value) {
            if (is_string($value)) {
                $result[] = $value;
            }
        }

        return $result;
    }
}
