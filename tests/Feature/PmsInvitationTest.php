<?php

use App\Mail\AdminActivationCredentialsMail;
use App\Models\TrainingApplication;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Spatie\Permission\Models\Role;

test('PMS invitations wait for commit and use the application employee ID', function (bool $commit) {
    Mail::fake();
    Role::findOrCreate('employee', 'web');
    config(['services.lnd.api_token' => 'demo']);
    DB::beginTransaction();
    $this->withToken('demo')->postJson('/api/lnd/development-plans', [
        'external_plan_id' => 'plan-123', 'source_system' => 'smart-pms',
        'employee' => ['id' => 123, 'name' => 'Demo Person', 'email' => 'person@example.test'],
        'period' => ['id' => 1, 'name' => 'Annual'],
        'performance' => ['official_score' => 3, 'official_rating' => 'Good'],
        'ipcr' => ['score' => 3], 'idp_rows' => [['developmental_activity' => 'Writing']],
    ])->assertCreated();
    Mail::assertNothingSent();
    if (! $commit) {
        DB::rollBack();
        Mail::assertNothingSent();

        return;
    }

    DB::commit();
    $application = TrainingApplication::sole();
    expect($application->employee_id)->toBe('PMS-123');
    Mail::assertSent(AdminActivationCredentialsMail::class, fn ($mail) => $mail->user->employee_id === $application->employee_id
        && str_contains($mail->activationUrl, 'employee_id=PMS-123'));
})->with([true, false]);
