<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $training_application_id
 * @property Carbon $attendance_date
 * @property string $proof_path
 * @property Carbon|null $submitted_at
 * @property int|null $confirmed_by
 * @property Carbon|null $confirmed_at
 * @property-read TrainingApplication $trainingApplication
 * @property-read User|null $confirmer
 */
#[Fillable(['training_application_id', 'attendance_date', 'proof_path', 'submitted_at', 'confirmed_by', 'confirmed_at'])]
class TrainingAttendanceSubmission extends Model
{
    protected function casts(): array
    {
        return [
            'attendance_date' => 'date',
            'submitted_at' => 'datetime',
            'confirmed_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<TrainingApplication, $this> */
    public function trainingApplication(): BelongsTo
    {
        return $this->belongsTo(TrainingApplication::class);
    }

    /** @return BelongsTo<User, $this> */
    public function confirmer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'confirmed_by');
    }
}
