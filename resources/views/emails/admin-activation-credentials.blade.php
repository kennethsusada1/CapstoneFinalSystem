<div style="margin:0;padding:24px 12px;background:#f5f7fb;font-family:Arial,sans-serif;color:#16324f;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #dbe4ee;border-radius:16px;padding:28px 24px;">
        <div style="font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#56708c;margin-bottom:12px;">
            Smart L&amp;D
        </div>

        <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#10233a;">
            Employee ID Activation
        </h1>

        <p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#4a5d73;">
            Your administrator created your Smart L&amp;D account. Your Employee ID below is also your activation code.
        </p>

        <div style="margin:0 0 20px;padding:16px 18px;background:#f7fbff;border:1px solid #cfe0f2;border-radius:12px;">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6b7f95;margin-bottom:6px;">
                Activation code / Employee ID
            </div>
            <div style="font-size:30px;font-weight:800;letter-spacing:0.06em;color:#0f3b68;">
                {{ $user->employee_id }}
            </div>
        </div>

        <ol style="padding-left:20px;font-size:15px;line-height:1.7;color:#4a5d73;">
            <li>Open the activation page using the button below.</li>
            <li>Enter your Employee ID as the activation code.</li>
            <li>Confirm your details and create your password.</li>
            <li>Sign in using this email address and your new password.</li>
        </ol>

        <a href="{{ $activationUrl }}" style="display:inline-block;padding:13px 20px;background:#0f5ea8;color:#ffffff;text-decoration:none;border-radius:10px;font-size:15px;font-weight:700;">
            Open Activation Page
        </a>

        <p style="margin:20px 0 0;font-size:13px;line-height:1.7;color:#6b7f95;">
            If the button does not open, use this link:
            <br>
            <a href="{{ $activationUrl }}" style="color:#0f5ea8;text-decoration:none;">{{ $activationUrl }}</a>
        </p>
    </div>
</div>
