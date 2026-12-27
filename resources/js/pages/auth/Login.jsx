import { Head, useForm, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import GuestLayout from '@/layouts/GuestLayout';

function Field({ id, label, error, hint, ...inputProps }) {
    return (
        <div className="auth-field">
            <label htmlFor={id}>{label}</label>
            {hint && (
                <p id={`${id}-hint`} className="auth-hint">
                    {hint}
                </p>
            )}
            <input
                id={id}
                name={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={
                    [hint && `${id}-hint`, error && `${id}-error`]
                        .filter(Boolean)
                        .join(' ') || undefined
                }
                {...inputProps}
            />
            {error && (
                <p id={`${id}-error`} className="auth-field-error">
                    {error}
                </p>
            )}
        </div>
    );
}

const modeMeta = {
    'reset-password': {
        title: 'Choose a new password',
        subtitle: 'Set a new password for your L&D account.',
        action: 'Reset password',
    },
    login: {
        title: 'Sign in to your account',
        subtitle: 'Use your registered L&D email and password.',
        action: 'Sign in',
    },
    'activate-verify': {
        title: 'Activate your account',
        subtitle:
            'Use the Employee ID emailed by your administrator as your activation code.',
        action: 'Verify activation code',
    },
    'activate-complete': {
        title: 'Complete account activation',
        subtitle: 'Confirm your details and create your password.',
        action: 'Activate account',
    },
    forgot: {
        title: 'Reset your password',
        subtitle: 'We will email you a link to reset your password.',
        action: 'Send reset link',
    },
};

function LoginContent({
    canResetPassword = true,
    status,
    mode: initialMode = 'login',
    token = '',
    email = '',
}) {
    const page = usePage();
    const params = new URLSearchParams(page.url.split('?')[1] || '');
    const queryToken = params.get('token') || token;
    const queryEmail = params.get('email') || email;
    const queryEmployeeId = params.get('employee_id') || '';
    const queryMode = params.get('mode');
    const resolvedMode = useMemo(() => {
        if (initialMode === 'reset-password') {
            return 'reset-password';
        }

        if (queryToken && queryEmail) {
            return 'activate-complete';
        }

        const requested = queryMode || initialMode;

        return Object.hasOwn(modeMeta, requested) ? requested : 'login';
    }, [initialMode, queryEmail, queryMode, queryToken]);
    const [selectedMode, setSelectedMode] = useState(null);
    const mode = selectedMode ?? resolvedMode;
    const [darkMode, setDarkMode] = useState(
        () => localStorage.getItem('theme') === 'dark',
    );
    const loginForm = useForm({ email: '', password: '', remember: false });
    const verifyForm = useForm({
        employee_id: queryEmployeeId,
        token: queryToken,
    });
    const completeForm = useForm({
        token: queryToken,
        email: queryEmail,
        employee_id: queryEmployeeId,
        name: '',
        address: '',
        office: '',
        password: '',
        password_confirmation: '',
        photo: null,
    });
    const forgotForm = useForm({ email: queryEmail });
    const resetForm = useForm({
        token: queryToken,
        email: queryEmail,
        password: '',
        password_confirmation: '',
    });
    const forms = {
        login: loginForm,
        'activate-verify': verifyForm,
        'activate-complete': completeForm,
        forgot: forgotForm,
        'reset-password': resetForm,
    };
    const form = forms[mode];
    const meta = modeMeta[mode];
    const errors = Object.values(form.errors).filter(Boolean);

    useEffect(() => {
        document.documentElement.setAttribute(
            'data-theme',
            darkMode ? 'dark' : 'light',
        );
        localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    }, [darkMode]);

    const changeMode = (next) => {
        Object.values(forms).forEach((item) => item.clearErrors());
        setSelectedMode(next);
    };

    const submit = (event) => {
        event.preventDefault();
        const endpoints = {
            login: '/login',
            'activate-verify': '/send/id',
            'activate-complete': '/activate/complete',
            forgot: '/forgot-password',
            'reset-password': '/reset-password',
        };

        form.post(endpoints[mode], {
            resetOnSuccess: mode === 'login' ? ['password'] : [],
            onError: () =>
                document
                    .querySelector('.auth-form-card [aria-invalid="true"]')
                    ?.focus(),
        });
    };

    return (
        <GuestLayout
            actions={
                <button
                    type="button"
                    className="text-control"
                    onClick={() => setDarkMode((value) => !value)}
                    aria-label={
                        darkMode
                            ? 'Use light appearance'
                            : 'Use dark appearance'
                    }
                >
                    {darkMode ? 'Light mode' : 'Dark mode'}
                </button>
            }
        >
            <Head title={meta.title} />
            <div className="auth-page-shell">
                <section className="auth-introduction">
                    <div className="auth-eyebrow">
                        Personnel services portal
                    </div>
                    <h1>Employee learning and development</h1>
                    <p>
                        Access learning needs assessments, training
                        applications, and development records.
                    </p>
                    <ol className="auth-service-list">
                        <li>
                            <span aria-hidden="true">01</span>
                            <div>
                                <strong>Assess learning needs</strong>
                                <p>
                                    Identify skills to develop with your
                                    supervisor.
                                </p>
                            </div>
                        </li>
                        <li>
                            <span aria-hidden="true">02</span>
                            <div>
                                <strong>Access training opportunities</strong>
                                <p>
                                    Apply for programs aligned with your
                                    development needs.
                                </p>
                            </div>
                        </li>
                        <li>
                            <span aria-hidden="true">03</span>
                            <div>
                                <strong>Maintain development records</strong>
                                <p>
                                    Follow applications and submit learning
                                    action plans.
                                </p>
                            </div>
                        </li>
                    </ol>
                    <div className="auth-help">
                        <p>
                            For account assistance, contact your L&amp;D
                            Secretariat or system administrator.
                        </p>
                    </div>
                </section>
                <section
                    className="auth-form-card"
                    aria-labelledby="auth-form-title"
                >
                    <div className="auth-card-heading">
                        <h2 id="auth-form-title">{meta.title}</h2>
                        <p>{meta.subtitle}</p>
                    </div>
                    {status && (
                        <div className="auth-alert success" role="status">
                            {status}
                        </div>
                    )}
                    {errors.length > 0 && (
                        <div className="auth-alert error" role="alert">
                            <strong>Please check the following:</strong>
                            <ul>
                                {errors.map((error, index) => (
                                    <li key={index}>{error}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <form onSubmit={submit} aria-labelledby="auth-form-title">
                        {mode === 'login' && (
                            <>
                                <Field
                                    id="email"
                                    label="Email address"
                                    type="email"
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    required
                                    value={loginForm.data.email}
                                    onChange={(event) =>
                                        loginForm.setData(
                                            'email',
                                            event.target.value,
                                        )
                                    }
                                    error={loginForm.errors.email}
                                />
                                <Field
                                    id="password"
                                    label="Password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={loginForm.data.password}
                                    onChange={(event) =>
                                        loginForm.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                    error={loginForm.errors.password}
                                />
                                <div className="auth-form-options">
                                    <label className="auth-checkbox">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            checked={loginForm.data.remember}
                                            onChange={(event) =>
                                                loginForm.setData(
                                                    'remember',
                                                    event.target.checked,
                                                )
                                            }
                                        />
                                        Remember me
                                    </label>
                                    {canResetPassword && (
                                        <button
                                            type="button"
                                            className="auth-text-button"
                                            onClick={() => changeMode('forgot')}
                                        >
                                            Forgot password?
                                        </button>
                                    )}
                                </div>
                            </>
                        )}
                        {mode === 'activate-verify' && (
                            <Field
                                id="employee_id"
                                label="Activation code (Employee ID)"
                                hint="Open the activation link from your administrator’s email and enter the Employee ID shown in that message."
                                autoComplete="one-time-code"
                                autoCapitalize="none"
                                spellCheck={false}
                                required
                                value={verifyForm.data.employee_id}
                                onChange={(event) =>
                                    verifyForm.setData(
                                        'employee_id',
                                        event.target.value,
                                    )
                                }
                                error={verifyForm.errors.employee_id}
                            />
                        )}
                        {mode === 'activate-complete' && (
                            <>
                                <input
                                    type="hidden"
                                    name="token"
                                    value={completeForm.data.token}
                                />
                                <input
                                    type="hidden"
                                    name="email"
                                    value={completeForm.data.email}
                                />
                                <div className="auth-alert info">
                                    Employee verified. Complete your profile
                                    below.
                                </div>
                                <Field
                                    id="name"
                                    label="Full name"
                                    autoComplete="name"
                                    required
                                    value={completeForm.data.name}
                                    onChange={(event) =>
                                        completeForm.setData(
                                            'name',
                                            event.target.value,
                                        )
                                    }
                                    error={completeForm.errors.name}
                                />
                                <Field
                                    id="address"
                                    label="Address"
                                    autoComplete="street-address"
                                    required
                                    value={completeForm.data.address}
                                    onChange={(event) =>
                                        completeForm.setData(
                                            'address',
                                            event.target.value,
                                        )
                                    }
                                    error={completeForm.errors.address}
                                />
                                <Field
                                    id="office"
                                    label="Office"
                                    autoComplete="organization"
                                    required
                                    value={completeForm.data.office}
                                    onChange={(event) =>
                                        completeForm.setData(
                                            'office',
                                            event.target.value,
                                        )
                                    }
                                    error={completeForm.errors.office}
                                />
                                <Field
                                    id="password"
                                    label="Create password"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    hint="Use at least 8 characters, including uppercase, lowercase, and a number."
                                    value={completeForm.data.password}
                                    onChange={(event) =>
                                        completeForm.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                    error={completeForm.errors.password}
                                />
                                <Field
                                    id="password_confirmation"
                                    label="Confirm password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={
                                        completeForm.data.password_confirmation
                                    }
                                    onChange={(event) =>
                                        completeForm.setData(
                                            'password_confirmation',
                                            event.target.value,
                                        )
                                    }
                                    error={
                                        completeForm.errors
                                            .password_confirmation
                                    }
                                />
                                <Field
                                    id="photo"
                                    label="Profile photo (optional)"
                                    type="file"
                                    accept="image/*"
                                    hint="Upload an image up to 2 MB."
                                    onChange={(event) =>
                                        completeForm.setData(
                                            'photo',
                                            event.target.files?.[0] ?? null,
                                        )
                                    }
                                    error={completeForm.errors.photo}
                                />
                            </>
                        )}
                        {mode === 'reset-password' && (
                            <>
                                <input
                                    type="hidden"
                                    name="token"
                                    value={resetForm.data.token}
                                />
                                <Field
                                    id="email"
                                    label="Email address"
                                    type="email"
                                    autoComplete="username"
                                    required
                                    readOnly={Boolean(queryEmail)}
                                    value={resetForm.data.email}
                                    onChange={(event) =>
                                        resetForm.setData(
                                            'email',
                                            event.target.value,
                                        )
                                    }
                                    error={resetForm.errors.email}
                                />
                                <Field
                                    id="password"
                                    label="New password"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    required
                                    value={resetForm.data.password}
                                    onChange={(event) =>
                                        resetForm.setData(
                                            'password',
                                            event.target.value,
                                        )
                                    }
                                    error={resetForm.errors.password}
                                />
                                <Field
                                    id="password_confirmation"
                                    label="Confirm new password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={resetForm.data.password_confirmation}
                                    onChange={(event) =>
                                        resetForm.setData(
                                            'password_confirmation',
                                            event.target.value,
                                        )
                                    }
                                    error={
                                        resetForm.errors.password_confirmation
                                    }
                                />
                            </>
                        )}
                        {mode === 'forgot' && (
                            <Field
                                id="email"
                                label="Email address"
                                type="email"
                                autoComplete="email"
                                autoCapitalize="none"
                                spellCheck={false}
                                required
                                value={forgotForm.data.email}
                                onChange={(event) =>
                                    forgotForm.setData(
                                        'email',
                                        event.target.value,
                                    )
                                }
                                error={forgotForm.errors.email}
                            />
                        )}
                        <button
                            className="auth-submit"
                            type="submit"
                            disabled={form.processing}
                        >
                            {form.processing ? 'Please wait…' : meta.action}
                        </button>
                    </form>
                    <div className="auth-secondary-actions">
                        {mode === 'login' && (
                            <>
                                <span>First time using Smart L&amp;D?</span>
                                <button
                                    type="button"
                                    className="auth-outline-button"
                                    onClick={() =>
                                        changeMode('activate-verify')
                                    }
                                >
                                    Activate your account
                                </button>
                            </>
                        )}
                        {mode !== 'login' && (
                            <button
                                type="button"
                                className="auth-text-button"
                                onClick={() => changeMode('login')}
                            >
                                Back to sign in
                            </button>
                        )}
                    </div>
                </section>
            </div>
        </GuestLayout>
    );
}

export default function Login(props) {
    const page = usePage();

    return <LoginContent key={page.url} {...props} />;
}
