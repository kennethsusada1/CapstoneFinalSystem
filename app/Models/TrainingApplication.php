<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $learning_needs_analysis_id
 * @property int|null $training_referral_id
 * @property int|null $training_program_id
 * @property string|null $employee_id
 * @property string $training_title
 * @property string $training_type
 * @property string|null $delivery_mode
 * @property string|null $provider
 * @property string|null $venue
 * @property array<string, mixed>|null $request_details
 * @property string|null $office
 * @property Carbon|null $start_date
 * @property Carbon|null $end_date
 * @property int $progress_percent
 * @property string $status
 * @property string $secretariat_status
 * @property string|null $process_remarks
 * @property int|null $processed_by
 * @property Carbon|null $processed_at
 * @property bool $is_attended
 * @property string|null $attendance_proof_path
 * @property Carbon|null $attendance_submitted_at
 * @property int|null $attendance_confirmed_by
 * @property Carbon|null $attendance_confirmed_at
 * @property Carbon|null $completed_on
 * @property-read int $total Aggregate alias returned by grouped report queries.
 * @property-read User $user
 * @property-read LearningNeedsAnalysis|null $learningNeedsAnalysis
 * @property-read LearningDevelopmentPlan|null $learningDevelopmentPlan
 * @property-read TrainingReferral|null $trainingReferral
 * @property-read HasMany<TrainingAttendanceSubmission, $this> $attendanceSubmissions
 */
#[Fillable([
    'user_id',
    'learning_needs_analysis_id',
    'training_referral_id',
    'training_program_id',
    'employee_id',
    'training_title',
    'training_type',
    'delivery_mode',
    'provider',
    'venue',
    'request_details',
    'office',
    'start_date',
    'end_date',
    'progress_percent',
    'status',
    'secretariat_status',
    'process_remarks',
    'processed_by',
    'processed_at',
    'is_attended',
    'attendance_proof_path',
    'attendance_submitted_at',
    'attendance_confirmed_by',
    'attendance_confirmed_at',
    'completed_on',
])]
class TrainingApplication extends Model
{
    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'completed_on' => 'date',
            'processed_at' => 'datetime',
            'is_attended' => 'boolean',
            'request_details' => 'array',
            'attendance_submitted_at' => 'datetime',
            'attendance_confirmed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<LearningNeedsAnalysis, $this>
     */
    public function learningNeedsAnalysis(): BelongsTo
    {
        return $this->belongsTo(LearningNeedsAnalysis::class);
    }

    /**
     * @return HasOne<LearningDevelopmentPlan, $this>
     */
    public function learningDevelopmentPlan(): HasOne
    {
        return $this->hasOne(LearningDevelopmentPlan::class);
    }

    /**
     * @return BelongsTo<TrainingReferral, $this>
     */
    public function trainingReferral(): BelongsTo
    {
        return $this->belongsTo(TrainingReferral::class);
    }

    /**
     * @return BelongsTo<TrainingProgram, $this>
     */
    public function trainingProgram(): BelongsTo
    {
        return $this->belongsTo(TrainingProgram::class);
    }

    /** @return HasMany<TrainingAttendanceSubmission, $this> */
    public function attendanceSubmissions(): HasMany
    {
        return $this->hasMany(TrainingAttendanceSubmission::class);
    }
}
