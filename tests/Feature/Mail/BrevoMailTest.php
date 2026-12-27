<?php

use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Spatie\Permission\Models\Role;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Component\Mailer\Bridge\Brevo\Transport\BrevoApiTransport;

beforeEach(function () {
    config([
        'mail.default' => 'brevo',
        'mail.from.address' => 'sender@example.test',
        'mail.from.name' => 'Smart L&D',
        'services.brevo.key' => 'test-brevo-key',
    ]);
    Mail::purge('brevo');

    Role::findOrCreate('system-admin', 'web');
    Role::findOrCreate('employee', 'web');
    $this->admin = User::factory()->create();
    $this->admin->assignRole('system-admin');
});

test('Brevo sends the admin-created employee invitation with the employee ID and activation link', function () {
    $payload = null;
    $client = new MockHttpClient(function ($method, $url, $options) use (&$payload) {
        expect($method)->toBe('POST')
            ->and($url)->toBe('https://api.brevo.com/v3/smtp/email');
        $payload = json_decode($options['body'], true, flags: JSON_THROW_ON_ERROR);

        return new MockResponse('{"messageId":"<activation@example.test>"}', ['http_code' => 201]);
    });

    $mailer = Mail::mailer('brevo');
    expect($mailer->getSymfonyTransport())->toBeInstanceOf(BrevoApiTransport::class);
    $mailer->setSymfonyTransport(new BrevoApiTransport('test-brevo-key', $client));

    $this->actingAs($this->admin)->post('/admin/users/manual-employee', [
        'name' => 'Brevo Demo Employee',
        'email' => 'brevo.demo@example.test',
        'role' => 'employee',
        'office' => 'Operations',
    ])->assertRedirect()->assertSessionHasNoErrors();

    $user = User::where('email', 'brevo.demo@example.test')->firstOrFail();
    expect($user->activation_sent_at)->not->toBeNull()
        ->and($user->email_verified_at)->toBeNull()
        ->and($payload['sender']['email'])->toBe('sender@example.test')
        ->and($payload['to'][0]['email'])->toBe($user->email)
        ->and($payload['subject'])->toBe('Smart L&D Employee ID Activation')
        ->and($payload['htmlContent'])->toContain($user->employee_id)
        ->and($payload['textContent'])->toContain($user->employee_id, 'token='.$user->activation_token)
        ->and($client->getRequestsCount())->toBe(1);
});

test('a rejected Brevo invitation leaves the account pending and reports the delivery error', function () {
    $client = new MockHttpClient(new MockResponse(
        '{"code":"invalid_parameter","message":"Sender must be verified"}',
        ['http_code' => 400],
    ));
    Mail::mailer('brevo')->setSymfonyTransport(new BrevoApiTransport('test-brevo-key', $client));

    $this->actingAs($this->admin)->post('/admin/users/manual-employee', [
        'name' => 'Pending Brevo Employee',
        'email' => 'brevo.pending@example.test',
        'role' => 'employee',
        'office' => 'Operations',
    ])->assertRedirect()->assertSessionHasErrors('email');

    $user = User::where('email', 'brevo.pending@example.test')->firstOrFail();
    expect($user->activation_sent_at)->toBeNull()
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->activation_token)->not->toBeNull()
        ->and($client->getRequestsCount())->toBe(1);
});

test('an unconfigured Brevo key leaves the employee invitation unsent', function () {
    config(['services.brevo.key' => null]);

    $this->actingAs($this->admin)->post('/admin/users/manual-employee', [
        'name' => 'Unconfigured Brevo Employee',
        'email' => 'brevo.unconfigured@example.test',
        'role' => 'employee',
        'office' => 'Operations',
    ])->assertRedirect()->assertSessionHasErrors('email');

    expect(User::where('email', 'brevo.unconfigured@example.test')->firstOrFail()->activation_sent_at)->toBeNull();
});
