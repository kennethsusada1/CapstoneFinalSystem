<?php

use App\Mail\AdminActivationCredentialsMail;
use App\Models\EmployeeRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    foreach (['system-admin', 'secretariat', 'hrdc', 'supervisor', 'employee'] as $role) {
        Role::findOrCreate($role, 'web');
    }
});

test('admin-created account emails its employee ID and the employee uses that ID to activate and sign in', function () {
    Mail::fake();
    $admin = User::factory()->create();
    $admin->assignRole('system-admin');

    $this->actingAs($admin)->post('/admin/users/manual-employee', [
        'name' => 'Activation Demo Employee',
        'email' => 'activation.demo@example.test',
        'role' => 'employee',
        'office' => 'Operations',
    ])->assertRedirect()->assertSessionHasNoErrors();

    $user = User::query()->where('email', 'activation.demo@example.test')->firstOrFail();
    $mail = Mail::sent(AdminActivationCredentialsMail::class)->sole();
    $token = $user->activation_token;
    expect($user->hasRole('employee'))->toBeTrue()
        ->and($user->activation_sent_at)->not->toBeNull()
        ->and($user->email_verified_at)->toBeNull()
        ->and($mail->user->employee_id)->toBe($user->employee_id)
        ->and($mail->render())->toContain('Activation code / Employee ID', $user->employee_id)
        ->and(view('emails.admin-activation-credentials-text', ['user' => $user, 'activationUrl' => $mail->activationUrl])->render())->toContain($mail->activationUrl)
        ->and(Hash::check($user->employee_id, $user->password))->toBeFalse();
    parse_str(parse_url($mail->activationUrl, PHP_URL_QUERY), $query);
    expect($query['employee_id'])->toBe($user->employee_id)->and($query['token'])->toBe($token);

    $this->post('/logout')->assertRedirect();
    $this->get($mail->activationUrl)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('mode', 'activate-verify')->where('token', $token));
    $this->post('/send/id', ['employee_id' => $user->employee_id, 'token' => $token])
        ->assertRedirect()->assertSessionHasNoErrors();
    $payload = [
        'employee_id' => $user->employee_id,
        'token' => $token,
        'email' => $user->email,
        'name' => $user->name,
        'address' => 'Demo office address',
        'office' => 'Operations',
        'password' => 'EmployeePass123!',
        'password_confirmation' => 'EmployeePass123!',
    ];
    $this->post('/activate/complete', $payload)->assertRedirect('/activate-account/sign-in')->assertSessionHasNoErrors();
    expect($user->fresh()->activation_token)->toBeNull()
        ->and($user->fresh()->email_verified_at)->not->toBeNull()
        ->and(Hash::check('EmployeePass123!', $user->fresh()->password))->toBeTrue();
    $this->post('/send/id', ['employee_id' => $user->employee_id, 'token' => $token])->assertSessionHasErrors('employee_id');
    $this->post('/activate/complete', $payload)->assertRedirect('/activate-account')->assertSessionHasErrors('employee_id');
    $this->post('/login', ['email' => $user->email, 'password' => 'EmployeePass123!'])
        ->assertRedirect('/employee')->assertSessionHasNoErrors();
    $this->assertAuthenticatedAs($user);
});

test('activation rejects an incorrect employee ID or a missing email invitation', function () {
    $user = User::factory()->create([
        'employee_id' => 'EMP-CODE-001', 'activation_token' => 'email-invitation-proof',
        'activation_sent_at' => now(), 'email_verified_at' => null,
    ]);
    $this->post('/send/id', ['employee_id' => 'WRONG-ID', 'token' => $user->activation_token])
        ->assertSessionHasErrors('employee_id');
    $this->post('/send/id', ['employee_id' => $user->employee_id])
        ->assertSessionHasErrors('token');
    $this->post('/send/id', ['employee_id' => $user->employee_id, 'token' => 'wrong-invitation'])
        ->assertSessionHasErrors('employee_id');
    expect($user->fresh()->email_verified_at)->toBeNull();
});

test('failed automatic activation email leaves a pending account that the admin can resend', function () {
    config(['mail.default' => 'smtp']);
    Mail::shouldReceive('to')->once()->andThrow(new RuntimeException('Transport unavailable'));
    $admin = User::factory()->create();
    $admin->assignRole('system-admin');

    $this->actingAs($admin)->post('/admin/users/manual-employee', [
        'name' => 'Pending Email Employee', 'email' => 'pending.mail@example.test',
        'role' => 'employee', 'office' => 'Operations',
    ])->assertRedirect()->assertSessionHasErrors('email');
    $user = User::query()->where('email', 'pending.mail@example.test')->firstOrFail();
    expect($user->activation_sent_at)->toBeNull()->and($user->activation_token)->not->toBeNull()
        ->and($user->email_verified_at)->toBeNull();
});

test('failed activation resend preserves the previously issued code and account credentials', function () {
    config(['mail.default' => 'smtp']);
    Mail::shouldReceive('to')->once()->andThrow(new RuntimeException('Transport unavailable'));
    $admin = User::factory()->create();
    $admin->assignRole('system-admin');
    $user = User::factory()->create([
        'employee_id' => 'EMP-RESEND-001', 'activation_token' => 'previous-invitation',
        'activation_sent_at' => now()->subHour(), 'email_verified_at' => null,
    ]);
    $original = $user->only(['password', 'activation_token', 'activation_sent_at', 'email_verified_at']);
    $this->actingAs($admin)->post("/admin/users/{$user->id}/resend-activation")
        ->assertSessionHasErrors('email');
    expect($user->fresh()->only(array_keys($original)))->toEqual($original);
});

test('activation resend sends the same employee ID with a fresh invitation', function () {
    Mail::fake();
    $admin = User::factory()->create();
    $admin->assignRole('system-admin');
    $user = User::factory()->create([
        'employee_id' => 'EMP-RESEND-002', 'activation_token' => 'old-invitation',
        'email_verified_at' => null,
    ]);
    $this->actingAs($admin)->post("/admin/users/{$user->id}/resend-activation")
        ->assertRedirect()->assertSessionHasNoErrors();
    $mail = Mail::sent(AdminActivationCredentialsMail::class)->sole();
    expect($user->fresh()->employee_id)->toBe('EMP-RESEND-002')
        ->and($user->fresh()->activation_token)->not->toBe('old-invitation')
        ->and($mail->render())->toContain('EMP-RESEND-002');
});

test('activated accounts cannot be reset by resending activation', function () {
    Mail::fake();
    $admin = User::factory()->create();
    $admin->assignRole('system-admin');
    $user = User::factory()->create(['activation_token' => null]);
    $password = $user->password;
    $this->actingAs($admin)->post("/admin/users/{$user->id}/resend-activation")
        ->assertSessionHasErrors('email');
    expect($user->fresh()->password)->toBe($password)->and($user->fresh()->email_verified_at)->not->toBeNull();
    Mail::assertNothingSent();
});

test('employees cannot create accounts and public registration is disabled', function () {
    $employee = User::factory()->create();
    $employee->assignRole('employee');
    $this->actingAs($employee)->post('/admin/users/manual-employee', [
        'name' => 'Unauthorized', 'email' => 'unauthorized@example.test', 'role' => 'employee', 'office' => 'Operations',
    ])->assertForbidden();
    $this->post('/logout');
    $this->get('/register')->assertNotFound();
    $this->post('/register', [])->assertNotFound();
});

test('admin can create an employee account and send activation credentials', function () {
    Mail::fake();

    $admin = User::factory()->create([
        'employee_id' => 'ADM-001',
    ]);
    $admin->syncRoles(['system-admin']);

    $employee = EmployeeRecord::query()->create([
        'employee_id' => 'EMP-999',
        'first_name' => 'Jane',
        'last_name' => 'Doe',
        'email' => 'jane.doe@example.com',
        'office' => 'HR Office',
        'position' => 'Staff',
        'employment_status' => 'Active',
        'source' => 'HRMS Import',
        'last_imported_at' => now(),
    ]);

    $response = $this
        ->actingAs($admin)
        ->post('/admin/users', [
            'employee_id' => $employee->employee_id,
            'role' => 'employee',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $user = User::query()->where('employee_id', $employee->employee_id)->firstOrFail();

    expect($user->activation_sent_at)->not->toBeNull();
    expect($user->activation_token)->not->toBeNull();

    Mail::assertSent(AdminActivationCredentialsMail::class, function (AdminActivationCredentialsMail $mail) use ($user) {
        return $mail->user->is($user)
            && $mail->activationToken === $user->activation_token
            && str_contains($mail->activationUrl, '/activate-account')
            && str_contains($mail->activationUrl, urlencode($user->employee_id));
    });
});

test('activation login screen reflects redirect token and email', function () {
    $response = $this->get('/login?mode=activate-complete&token=abc123&email=jane.doe%40example.com');

    $response->assertOk();

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Auth/Login')
        ->where('mode', 'activate-complete')
        ->where('token', 'abc123')
        ->where('email', 'jane.doe@example.com'),
    );
});

test('activation entry route renders activation verify screen', function () {
    $response = $this->get('/activate-account?employee_id=EMP-999');

    $response->assertOk();

    $response->assertInertia(fn (Assert $page) => $page
        ->component('Auth/Login')
        ->where('mode', 'activate-verify'),
    );
});

test('activation verify forces navigation to complete step for inertia requests', function () {
    $user = User::factory()->create([
        'email' => 'verify.employee@example.com',
        'employee_id' => 'EMP-777',
        'activation_token' => 'verify-token-777',
        'activation_sent_at' => now(),
        'email_verified_at' => null,
    ]);

    $response = $this
        ->withHeader('X-Inertia', 'true')
        ->post('/send/id', [
            'employee_id' => $user->employee_id,
            'token' => $user->activation_token,
        ]);

    $response
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', url('/activate-account/complete').'?'.http_build_query([
            'token' => 'verify-token-777', 'email' => $user->email, 'employee_id' => $user->employee_id,
        ]));
});

test('employee can complete activation with profile details and medium-strength password', function () {
    $employee = EmployeeRecord::query()->create([
        'employee_id' => 'EMP-123',
        'first_name' => 'Jane',
        'last_name' => 'Doe',
        'email' => 'jane.activation@example.com',
        'office' => 'Old Office',
        'position' => 'Staff',
        'employment_status' => 'Active',
        'source' => 'HRMS Import',
        'last_imported_at' => now(),
    ]);

    $user = User::factory()->create([
        'name' => 'Jane Doe',
        'email' => $employee->email,
        'employee_id' => $employee->employee_id,
        'activation_token' => 'activate-token-123',
        'email_verified_at' => null,
    ]);

    $response = $this->post('/activate/complete', [
        'token' => 'activate-token-123',
        'email' => $employee->email,
        'employee_id' => $employee->employee_id,
        'name' => 'Jane A. Doe',
        'address' => '123 Mabini Street',
        'office' => 'Learning Office',
        'password' => 'Secure123',
        'password_confirmation' => 'Secure123',
    ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect('/activate-account/sign-in');

    $user->refresh();
    $employee->refresh();

    expect($user->name)->toBe('Jane A. Doe');
    expect($user->address)->toBe('123 Mabini Street');
    expect($user->office)->toBe('Learning Office');
    expect($user->activation_token)->toBeNull();
    expect($user->email_verified_at)->not->toBeNull();
    expect($employee->office)->toBe('Learning Office');
});

test('activation requires a medium-strength password', function () {
    $user = User::factory()->create([
        'email' => 'weakpass@example.com',
        'employee_id' => 'EMP-124',
        'activation_token' => 'activate-token-124',
        'email_verified_at' => null,
    ]);

    $response = $this->from('/activate-account/complete')->post('/activate/complete', [
        'token' => 'activate-token-124',
        'email' => $user->email,
        'employee_id' => $user->employee_id,
        'name' => 'Weak Pass User',
        'address' => '456 Rizal Avenue',
        'office' => 'QA Office',
        'password' => 'weakpass',
        'password_confirmation' => 'weakpass',
    ]);

    $response
        ->assertSessionHasErrors('password')
        ->assertRedirect('/activate-account/complete');
});

test('admin can reassign a managed user role', function () {
    $admin = User::factory()->create([
        'employee_id' => 'ADM-001',
    ]);
    $admin->syncRoles(['system-admin']);

    $user = User::factory()->create([
        'employee_id' => 'EMP-500',
    ]);
    $user->syncRoles(['employee']);

    $response = $this
        ->actingAs($admin)
        ->patch("/admin/users/{$user->id}/role", [
            'role' => 'supervisor',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    expect($user->fresh()->hasRole('supervisor'))->toBeTrue();
});

test('admin cannot assign system admin through managed role update', function () {
    $admin = User::factory()->create([
        'employee_id' => 'ADM-001',
    ]);
    $admin->syncRoles(['system-admin']);

    $user = User::factory()->create([
        'employee_id' => 'EMP-501',
    ]);
    $user->syncRoles(['employee']);

    $response = $this
        ->actingAs($admin)
        ->patch("/admin/users/{$user->id}/role", [
            'role' => 'system-admin',
        ]);

    $response
        ->assertSessionHasErrors('role')
        ->assertRedirect();
});

test('admin can delete a managed user account', function () {
    $admin = User::factory()->create([
        'employee_id' => 'ADM-001',
    ]);
    $admin->syncRoles(['system-admin']);

    $employee = EmployeeRecord::query()->create([
        'employee_id' => 'EMP-600',
        'first_name' => 'Delete',
        'last_name' => 'Me',
        'email' => 'delete.me@example.com',
        'office' => 'Operations',
        'position' => 'Staff',
        'employment_status' => 'Active',
        'source' => 'Manual Admin Entry',
    ]);
    $user = User::factory()->create([
        'name' => 'Delete Me',
        'employee_id' => $employee->employee_id,
        'email' => $employee->email,
    ]);
    $user->syncRoles(['employee']);

    $this->actingAs($admin)
        ->delete("/admin/users/{$user->id}")
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    expect(User::query()->find($user->id))->toBeNull()
        ->and(EmployeeRecord::query()->find($employee->id))->toBeNull();
});

test('admin cannot delete a system administrator account', function () {
    $admin = User::factory()->create([
        'employee_id' => 'ADM-001',
    ]);
    $admin->syncRoles(['system-admin']);

    $otherAdmin = User::factory()->create([
        'employee_id' => 'ADM-002',
    ]);
    $otherAdmin->syncRoles(['system-admin']);

    $this->actingAs($admin)
        ->delete("/admin/users/{$otherAdmin->id}")
        ->assertSessionHasErrors('user')
        ->assertRedirect();

    expect(User::query()->find($otherAdmin->id))->not->toBeNull();
});
