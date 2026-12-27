import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { PageHero, Panel } from '../Shared';

const inputStyle = {
    width: '100%',
    padding: '0.7rem 0.85rem',
    fontSize: '0.88rem',
    background: 'var(--admin-bg-secondary)',
    color: 'var(--admin-text-primary)',
    border: '1px solid var(--admin-border-strong)',
    borderRadius: 'var(--admin-radius)',
};

const buttonStyle = {
    border: 'none',
    background: '#204f85',
    color: '#fff',
    borderRadius: 'var(--admin-radius)',
    padding: '0.7rem 1rem',
    cursor: 'pointer',
    fontWeight: 700,
};

export default function Index({ users, employees, assignableRoles }) {
    const { props } = usePage();
    const success = props?.flash?.success;
    const [showModal, setShowModal] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [selectedRoles, setSelectedRoles] = useState(
        Object.fromEntries(
            (users ?? []).map((user) => [
                user.id,
                user.is_manageable
                    ? user.roles?.[0] || 'employee'
                    : user.roles?.[0] || '',
            ]),
        ),
    );
    const activationForm = useForm({ employee_id: '', role: 'employee' });
    const roleForm = useForm({ role: 'employee' });
    const manualForm = useForm({
        name: '',
        role: 'employee',
        email: '',
        office: '',
    });

    const submitManual = (e) => {
        e.preventDefault();
        manualForm.post('/admin/users/manual-employee', {
            onSuccess: () => {
                setShowModal(false);
                manualForm.reset();
            },
            onError: (errors) => {
                if (errors.email?.startsWith('The account was created,')) {
                    setShowModal(false);
                }
            },
        });
    };

    const send = (row) => {
        const selectedRole =
            selectedRoles[row.id] || row.roles?.[0] || 'employee';

        if (row.source === 'employee') {
            activationForm
                .transform(() => ({
                    employee_id: row.employee_id,
                    role: selectedRole,
                }))
                .post('/admin/users');
            return;
        }

        activationForm.post(`/admin/users/${row.id}/resend-activation`);
    };

    const getActivationActionLabel = (row) => {
        if (row.email_verified_at) return 'Activated';
        if (row.source === 'employee') return 'Create account & email ID';
        return row.activation_sent_at ? 'Resend activation' : 'Send activation';
    };

    const saveRole = (row) => {
        const selectedRole = selectedRoles[row.id] || 'employee';
        roleForm
            .transform(() => ({
                role: selectedRole,
            }))
            .patch(`/admin/users/${row.id}/role`);
    };

    const removeAccount = (row) => {
        setDeleteError('');
        setDeletingId(row.id);
        router.delete(`/admin/users/${row.id}`, {
            preserveScroll: true,
            onSuccess: () => setPendingDelete(null),
            onError: (errors) => {
                setDeleteError(
                    errors?.user ||
                        errors?.message ||
                        'The account could not be deleted. Please try again.',
                );
            },
            onFinish: () => setDeletingId(null),
        });
    };

    return (
        <AppLayout title="Users" description="Admin / User Accounts">
            <div className="sys-page">
                <PageHero
                    kicker="ACCESS AND ACTIVATION"
                    title="User accounts"
                    description="Activate employee accounts and manage access roles."
                    actions={
                        <>
                            <button
                                type="button"
                                className="sys-button"
                                onClick={() => setShowModal(true)}
                            >
                                Add employee
                            </button>
                            <Link
                                className="sys-button secondary"
                                href="/admin/employees"
                            >
                                Employee registry
                            </Link>
                        </>
                    }
                />
                {success && (
                    <div className="sys-success" role="status">
                        {success}
                    </div>
                )}
                {Object.keys(activationForm.errors).length > 0 && (
                    <div className="auth-alert error" aria-live="polite">
                        {Object.entries(activationForm.errors).map(
                            ([field, message]) => (
                                <p key={field}>{message}</p>
                            ),
                        )}
                    </div>
                )}
                {!showModal && manualForm.errors.email && (
                    <div className="auth-alert error" aria-live="polite">
                        {manualForm.errors.email}
                    </div>
                )}
                {deleteError && (
                    <div className="auth-alert error" role="alert">
                        {deleteError}
                    </div>
                )}
                <Panel
                    title="Managed user accounts"
                    subtitle="Send activation instructions, update roles, or remove an account."
                >
                    <p className="portal-table-hint">
                        Scroll horizontally to view all columns.
                    </p>
                    <div
                        className="sys-table-wrap"
                        role="region"
                        aria-label="User accounts table"
                        tabIndex={0}
                        style={{ overflowX: 'auto' }}
                    >
                        <table
                            className="sys-table admin-users-table"
                            style={{
                                width: '100%',
                                borderCollapse: 'collapse',
                            }}
                        >
                            <thead>
                                <tr
                                    style={{
                                        textAlign: 'left',
                                        color: 'var(--admin-text-muted)',
                                        fontSize: '0.76rem',
                                    }}
                                >
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Name
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Email
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Employee ID
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Role
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Activation
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Action
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(users ?? []).map((user) => (
                                    <tr
                                        key={user.id}
                                        style={{
                                            borderTop:
                                                '1px solid var(--admin-border)',
                                        }}
                                    >
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                            }}
                                        >
                                            {user.name}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: 'var(--admin-text-secondary)',
                                            }}
                                        >
                                            {user.email}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: 'var(--admin-text-secondary)',
                                                fontWeight: 700,
                                            }}
                                        >
                                            {user.employee_id || '-'}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                            }}
                                        >
                                            {user.source === 'employee' ||
                                            user.is_manageable ? (
                                                <select
                                                    value={
                                                        selectedRoles[
                                                            user.id
                                                        ] ||
                                                        user.roles?.[0] ||
                                                        'employee'
                                                    }
                                                    onChange={(e) =>
                                                        setSelectedRoles(
                                                            (current) => ({
                                                                ...current,
                                                                [user.id]:
                                                                    e.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    style={{
                                                        ...inputStyle,
                                                        minWidth: 150,
                                                        padding:
                                                            '0.5rem 0.65rem',
                                                    }}
                                                >
                                                    {(
                                                        assignableRoles ?? []
                                                    ).map((role) => (
                                                        <option
                                                            key={role}
                                                            value={role}
                                                        >
                                                            {role.replace(
                                                                '-',
                                                                ' ',
                                                            )}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <div
                                                    style={{
                                                        color: 'var(--admin-text-secondary)',
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    {user.roles?.[0] || '-'}
                                                </div>
                                            )}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: 'var(--admin-text-secondary)',
                                            }}
                                        >
                                            <div>
                                                {user.activation_sent_at ||
                                                    (user.source === 'employee'
                                                        ? 'No account yet'
                                                        : 'Not sent')}
                                            </div>
                                            <div
                                                style={{
                                                    fontSize: '0.74rem',
                                                    color: user.email_verified_at
                                                        ? '#34d399'
                                                        : '#facc15',
                                                }}
                                            >
                                                {user.email_verified_at
                                                    ? 'Activated'
                                                    : user.source === 'employee'
                                                      ? 'Pending account creation'
                                                      : 'Pending activation'}
                                            </div>
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    gap: '0.5rem',
                                                    flexWrap: 'wrap',
                                                }}
                                            >
                                                {user.source !== 'employee' &&
                                                    user.is_manageable && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                saveRole(user)
                                                            }
                                                            style={{
                                                                ...buttonStyle,
                                                                padding:
                                                                    '0.5rem 0.8rem',
                                                                fontSize:
                                                                    '0.8rem',
                                                                background:
                                                                    '#0f766e',
                                                            }}
                                                        >
                                                            Save Role
                                                        </button>
                                                    )}
                                                <button
                                                    type="button"
                                                    disabled={
                                                        Boolean(
                                                            user.email_verified_at,
                                                        ) ||
                                                        activationForm.processing
                                                    }
                                                    onClick={() => send(user)}
                                                    style={{
                                                        ...buttonStyle,
                                                        padding:
                                                            '0.5rem 0.8rem',
                                                        fontSize: '0.8rem',
                                                    }}
                                                >
                                                    {getActivationActionLabel(
                                                        user,
                                                    )}
                                                </button>
                                                {user.roles?.[0] !==
                                                    'system-admin' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPendingDelete(
                                                                user,
                                                            )
                                                        }
                                                        title="Delete"
                                                        aria-label={`Delete ${user.name}`}
                                                        style={{
                                                            border: 'none',
                                                            background:
                                                                '#b91c1c',
                                                            color: '#fff',
                                                            borderRadius:
                                                                'var(--admin-radius)',
                                                            minWidth: 58,
                                                            padding:
                                                                '0.4rem 0.6rem',
                                                            height: 34,
                                                            cursor: 'pointer',
                                                            display:
                                                                'inline-flex',
                                                            alignItems:
                                                                'center',
                                                            justifyContent:
                                                                'center',
                                                        }}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Panel>
            </div>

            {showModal && (
                <div
                    className="admin-modal-backdrop"
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1400,
                        background: 'rgba(4,10,24,0.64)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1rem',
                    }}
                >
                    <div
                        className="admin-modal-card"
                        style={{
                            width: '100%',
                            maxWidth: 520,
                            background: 'var(--admin-card)',
                            border: '1px solid var(--admin-border-strong)',
                            borderRadius: 'var(--admin-radius)',
                            boxShadow: 'none',
                            padding: '1.25rem',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '1rem',
                                marginBottom: '1rem',
                            }}
                        >
                            <div>
                                <div
                                    style={{
                                        fontSize: '1rem',
                                        fontWeight: 700,
                                        color: 'var(--admin-text-primary)',
                                    }}
                                >
                                    Add Employee
                                </div>
                                <div
                                    style={{
                                        fontSize: '0.8rem',
                                        color: 'var(--admin-text-muted)',
                                        marginTop: '0.25rem',
                                    }}
                                >
                                    Create a manual employee record that can be
                                    used for account activation.
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                style={{
                                    border: '1px solid var(--admin-border)',
                                    background: 'transparent',
                                    color: 'var(--admin-text-secondary)',
                                    minWidth: 58,
                                    padding: '0.4rem 0.6rem',
                                    height: 34,
                                    borderRadius: 'var(--admin-radius)',
                                    cursor: 'pointer',
                                }}
                            >
                                Close
                            </button>
                        </div>

                        <form
                            onSubmit={submitManual}
                            style={{ display: 'grid', gap: '0.85rem' }}
                        >
                            <div>
                                <div
                                    style={{
                                        fontSize: '0.8rem',
                                        color: 'var(--admin-text-secondary)',
                                        marginBottom: '0.35rem',
                                    }}
                                >
                                    Name
                                </div>
                                <input
                                    value={manualForm.data.name}
                                    onChange={(e) =>
                                        manualForm.setData(
                                            'name',
                                            e.target.value,
                                        )
                                    }
                                    style={inputStyle}
                                    type="text"
                                    placeholder="Full name"
                                />
                                {manualForm.errors.name && (
                                    <div
                                        style={{
                                            marginTop: '0.35rem',
                                            color: 'var(--admin-danger)',
                                            fontSize: '0.78rem',
                                        }}
                                    >
                                        {manualForm.errors.name}
                                    </div>
                                )}
                            </div>

                            <div
                                className="admin-form-grid"
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '0.75rem',
                                }}
                            >
                                <div>
                                    <div
                                        style={{
                                            fontSize: '0.8rem',
                                            color: 'var(--admin-text-secondary)',
                                            marginBottom: '0.35rem',
                                        }}
                                    >
                                        Role
                                    </div>
                                    <select
                                        value={manualForm.data.role}
                                        onChange={(e) =>
                                            manualForm.setData(
                                                'role',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                    >
                                        <option value="employee">
                                            Employee
                                        </option>
                                        <option value="supervisor">
                                            Supervisor
                                        </option>
                                        <option value="secretariat">
                                            Secretariat
                                        </option>
                                        <option value="hrdc">HRDC</option>
                                    </select>
                                    {manualForm.errors.role && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {manualForm.errors.role}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <div
                                        style={{
                                            fontSize: '0.8rem',
                                            color: 'var(--admin-text-secondary)',
                                            marginBottom: '0.35rem',
                                        }}
                                    >
                                        Office
                                    </div>
                                    <input
                                        value={manualForm.data.office}
                                        onChange={(e) =>
                                            manualForm.setData(
                                                'office',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                        placeholder="Office"
                                    />
                                    {manualForm.errors.office && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {manualForm.errors.office}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div>
                                <div
                                    style={{
                                        fontSize: '0.8rem',
                                        color: 'var(--admin-text-secondary)',
                                        marginBottom: '0.35rem',
                                    }}
                                >
                                    Gmail
                                </div>
                                <input
                                    value={manualForm.data.email}
                                    onChange={(e) =>
                                        manualForm.setData(
                                            'email',
                                            e.target.value,
                                        )
                                    }
                                    style={inputStyle}
                                    type="email"
                                    placeholder="name@gmail.com"
                                />
                                {manualForm.errors.email && (
                                    <div
                                        style={{
                                            marginTop: '0.35rem',
                                            color: 'var(--admin-danger)',
                                            fontSize: '0.78rem',
                                        }}
                                    >
                                        {manualForm.errors.email}
                                    </div>
                                )}
                            </div>

                            <div
                                className="admin-modal-actions"
                                style={{
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    gap: '0.75rem',
                                    marginTop: '0.35rem',
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    style={{
                                        border: '1px solid var(--admin-border-strong)',
                                        background: 'transparent',
                                        color: 'var(--admin-text-secondary)',
                                        borderRadius: 'var(--admin-radius)',
                                        padding: '0.7rem 1rem',
                                        cursor: 'pointer',
                                        fontWeight: 700,
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    style={buttonStyle}
                                    disabled={manualForm.processing}
                                >
                                    Save Employee
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {pendingDelete && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 16000,
                        background: 'rgba(3,7,18,0.72)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1rem',
                    }}
                >
                    <div
                        style={{
                            width: '100%',
                            maxWidth: 430,
                            background: 'var(--admin-card)',
                            border: '1px solid var(--admin-border-strong)',
                            borderRadius: 'var(--admin-radius)',
                            padding: '1.25rem',
                            boxShadow: 'none',
                        }}
                    >
                        <div
                            style={{
                                fontSize: '1rem',
                                fontWeight: 750,
                                color: 'var(--admin-text-primary)',
                            }}
                        >
                            Delete user account?
                        </div>
                        <p
                            style={{
                                margin: '0.65rem 0 0',
                                color: 'var(--admin-text-muted)',
                                fontSize: '0.86rem',
                                lineHeight: 1.6,
                            }}
                        >
                            This will permanently delete{' '}
                            <strong
                                style={{ color: 'var(--admin-text-primary)' }}
                            >
                                {pendingDelete.name}
                            </strong>
                            {pendingDelete.employee_id
                                ? ` (${pendingDelete.employee_id})`
                                : ''}{' '}
                            from user management.
                        </p>
                        <div
                            className="admin-modal-actions"
                            style={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                gap: '0.75rem',
                                marginTop: '1.1rem',
                            }}
                        >
                            <button
                                type="button"
                                onClick={() => setPendingDelete(null)}
                                disabled={deletingId !== null}
                                style={{
                                    padding: '0.65rem 0.9rem',
                                    borderRadius: 'var(--admin-radius)',
                                    border: '1px solid var(--admin-border)',
                                    background: 'transparent',
                                    color: 'var(--admin-text-secondary)',
                                    cursor:
                                        deletingId !== null
                                            ? 'wait'
                                            : 'pointer',
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => removeAccount(pendingDelete)}
                                disabled={deletingId !== null}
                                style={{
                                    padding: '0.65rem 0.9rem',
                                    borderRadius: 'var(--admin-radius)',
                                    border: 'none',
                                    background: '#b91c1c',
                                    color: '#fff',
                                    cursor:
                                        deletingId !== null
                                            ? 'wait'
                                            : 'pointer',
                                    fontWeight: 750,
                                }}
                            >
                                {deletingId !== null
                                    ? 'Deleting...'
                                    : 'Delete User'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
