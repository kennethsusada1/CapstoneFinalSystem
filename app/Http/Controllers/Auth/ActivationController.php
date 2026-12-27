<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\EmployeeRecord;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class ActivationController extends Controller
{
    public function sendId(Request $request): Response
    {
        $request->merge(['employee_id' => trim((string) $request->input('employee_id', ''))]);
        $validated = $request->validate([
            'employee_id' => ['required', 'string', 'max:255'],
            'token' => ['required', 'string', 'max:255'],
        ], ['token.required' => 'Open the activation link in the email from your administrator, then enter your Employee ID as the activation code.']);

        $user = User::query()
            ->where('employee_id', $validated['employee_id'])
            ->where('activation_token', $validated['token'])
            ->whereNotNull('activation_sent_at')
            ->whereNull('email_verified_at')
            ->first();

        if (! $user || ! $user->activation_token) {
            return back()->withErrors([
                'employee_id' => 'The Employee ID does not match this pending activation. Use the ID and activation link sent by your administrator.',
            ]);
        }

        $target = url('/activate-account/complete').'?'.http_build_query([
            'token' => $user->activation_token,
            'email' => $user->email,
            'employee_id' => $user->employee_id,
        ]);

        if ($request->header('X-Inertia')) {
            $request->session()->flash('status', 'Identity verified. You may now complete account activation.');

            return Inertia::location($target);
        }

        return redirect($target)->with('status', 'Identity verified. You may now complete account activation.');
    }

    public function complete(Request $request): Response
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'employee_id' => ['required', 'string', 'max:255'],
            'name' => ['required', 'string', 'max:255'],
            'address' => ['required', 'string', 'max:255'],
            'office' => ['required', 'string', 'max:255'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()],
            'photo' => ['nullable', 'file', 'image', 'max:2048'],
        ]);

        $user = User::query()
            ->where('email', $validated['email'])
            ->where('employee_id', $validated['employee_id'])
            ->where('activation_token', $validated['token'])
            ->whereNull('email_verified_at')
            ->first();

        if (! $user) {
            return redirect('/activate-account')
                ->withErrors([
                    'employee_id' => 'This activation session is invalid or has already been used. Please verify your employee ID again.',
                ]);
        }

        $employeeRecord = EmployeeRecord::query()
            ->where('employee_id', $user->employee_id)
            ->first();

        $user->forceFill([
            'name' => $validated['name'],
            'address' => $validated['address'],
            'office' => $validated['office'],
            'password' => Hash::make($validated['password']),
            'activation_token' => null,
            'email_verified_at' => now(),
        ])->save();

        if ($user->getRoleNames()->isEmpty() && filled($user->employee_id)) {
            $user->assignRole('employee');
        }

        $employeeRecord?->forceFill([
            'office' => $validated['office'],
        ])->save();

        event(new Verified($user));

        $target = url('/activate-account/sign-in');

        if ($request->header('X-Inertia')) {
            $request->session()->flash('status', 'Account activated successfully. You may now sign in.');

            return Inertia::location($target);
        }

        return redirect($target)->with('status', 'Account activated successfully. You may now sign in.');
    }
}
