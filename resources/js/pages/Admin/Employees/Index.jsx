import { router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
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

const textareaStyle = {
    ...inputStyle,
    minHeight: 180,
    resize: 'vertical',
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

export default function Index({ employees, filters }) {
    const { props } = usePage();
    const success = props?.flash?.success;
    const [search, setSearch] = useState(filters?.search ?? '');
    const [editingEmployee, setEditingEmployee] = useState(null);
    const importForm = useForm({
        csv: 'employee_id,first_name,last_name,middle_name,email,office,position,employment_status,supervisor_employee_id,education_level,role_family,seniority_level,hire_date,ipcr_2022,ipcr_2023,ipcr_2024,ipcr_2025,ipcr_2026\n',
    });
    const editForm = useForm({
        first_name: '',
        last_name: '',
        middle_name: '',
        email: '',
        office: '',
        supervisor_employee_id: '',
        position: '',
        education_level: '',
        role_family: '',
        seniority_level: '',
        hire_date: '',
        employment_status: 'Active',
    });

    useEffect(() => {
        setSearch(filters?.search ?? '');
    }, [filters?.search]);

    const submitImport = (e) => {
        e.preventDefault();
        importForm.post('/admin/employees/import');
    };

    const submitSearch = (e) => {
        e.preventDefault();
        router.get(
            '/admin/employees',
            { search },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openEditor = (employee) => {
        setEditingEmployee(employee);
        editForm.setData({
            first_name: employee.first_name ?? '',
            last_name: employee.last_name ?? '',
            middle_name: employee.middle_name ?? '',
            email: employee.email ?? '',
            office: employee.office ?? '',
            supervisor_employee_id: employee.supervisor_employee_id ?? '',
            position: employee.position ?? '',
            education_level: employee.education_level ?? '',
            role_family: employee.role_family ?? '',
            seniority_level:
                employee.seniority_level == null
                    ? ''
                    : String(employee.seniority_level),
            hire_date: employee.hire_date ?? '',
            employment_status: employee.employment_status ?? 'Active',
        });
        editForm.clearErrors();
    };

    const submitEdit = (e) => {
        e.preventDefault();

        if (!editingEmployee) {
            return;
        }

        editForm.patch(`/admin/employees/${editingEmployee.id}`, {
            onSuccess: () => {
                setEditingEmployee(null);
            },
        });
    };

    return (
        <AppLayout
            title="Employee Records"
            description="Admin / HRMS Employee Records"
        >
            <div className="sys-page">
                <PageHero
                    kicker="EMPLOYEE DATA HUB"
                    title="Employee records"
                    description="Find employees and maintain their office, position, and employment details."
                    href="/admin/users"
                    action="Manage linked accounts"
                />
                {success && (
                    <div className="sys-success" role="status">
                        {success}
                    </div>
                )}
                <Panel
                    title="Employee records"
                    subtitle="Review and update employee details."
                    action={
                        <form
                            className="admin-employee-search"
                            onSubmit={submitSearch}
                        >
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={inputStyle}
                                type="search"
                                aria-label="Search employee records"
                                placeholder="Name, office, or position"
                            />
                            <button type="submit" className="sys-button">
                                Search
                            </button>
                        </form>
                    }
                >
                    <p className="portal-table-hint">
                        Scroll horizontally to view all columns.
                    </p>
                    <div
                        className="sys-table-wrap"
                        role="region"
                        aria-label="Employee records table"
                        tabIndex={0}
                        style={{ overflowX: 'auto' }}
                    >
                        <table
                            className="sys-table admin-employees-table"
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
                                        Employee ID
                                    </th>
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
                                        Office
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Supervisor ID
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Position
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Status
                                    </th>
                                    <th
                                        scope="col"
                                        style={{ paddingBottom: '0.65rem' }}
                                    >
                                        Account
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
                                {(employees ?? []).map((employee) => (
                                    <tr
                                        key={employee.id}
                                        style={{
                                            borderTop:
                                                '1px solid var(--admin-border)',
                                        }}
                                    >
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                fontWeight: 700,
                                            }}
                                        >
                                            {employee.employee_id}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                            }}
                                        >
                                            <div
                                                style={{
                                                    color: 'var(--admin-text-primary)',
                                                    fontWeight: 600,
                                                }}
                                            >
                                                {employee.name}
                                            </div>
                                            <div
                                                style={{
                                                    color: 'var(--admin-text-muted)',
                                                    fontSize: '0.78rem',
                                                }}
                                            >
                                                {employee.email || 'No email'}
                                            </div>
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: 'var(--admin-text-secondary)',
                                            }}
                                        >
                                            {employee.office || '-'}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: 'var(--admin-text-secondary)',
                                            }}
                                        >
                                            {employee.supervisor_employee_id ||
                                                '-'}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: 'var(--admin-text-secondary)',
                                            }}
                                        >
                                            {employee.position || '-'}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                            }}
                                        >
                                            {employee.employment_status}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                                color: employee.has_account
                                                    ? 'var(--admin-success)'
                                                    : 'var(--admin-text-muted)',
                                            }}
                                        >
                                            {employee.has_account
                                                ? 'Linked'
                                                : 'Not linked'}
                                        </td>
                                        <td
                                            style={{
                                                padding: '0.8rem 0.75rem',
                                            }}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openEditor(employee)
                                                }
                                                style={{
                                                    ...buttonStyle,
                                                    padding: '0.5rem 0.8rem',
                                                    fontSize: '0.8rem',
                                                }}
                                            >
                                                Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Panel>
                <details
                    className="portal-disclosure"
                    open={importForm.hasErrors || undefined}
                >
                    <summary>
                        Import employee records
                        <span>
                            Add or update records from an HRMS CSV export.
                        </span>
                    </summary>
                    <div className="portal-disclosure-body">
                        <p>
                            Include employee details, supervisor employee IDs,
                            and historical IPCR ratings. The expected columns
                            are provided below.
                        </p>
                        <form
                            onSubmit={submitImport}
                            style={{ display: 'grid', gap: '0.75rem' }}
                        >
                            <label
                                htmlFor="employee-import-csv"
                                className="sys-title"
                            >
                                HRMS records (CSV)
                            </label>
                            <textarea
                                id="employee-import-csv"
                                value={importForm.data.csv}
                                onChange={(e) =>
                                    importForm.setData('csv', e.target.value)
                                }
                                style={textareaStyle}
                            />
                            {importForm.errors.csv && (
                                <div
                                    style={{
                                        color: 'var(--admin-danger)',
                                        fontSize: '0.78rem',
                                    }}
                                >
                                    {importForm.errors.csv}
                                </div>
                            )}
                            <div>
                                <button
                                    type="submit"
                                    style={buttonStyle}
                                    disabled={importForm.processing}
                                >
                                    Import Records
                                </button>
                            </div>
                        </form>
                    </div>
                </details>
            </div>

            {editingEmployee && (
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
                            maxWidth: 620,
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
                                    Edit Employee Record
                                </div>
                                <div
                                    style={{
                                        fontSize: '0.8rem',
                                        color: 'var(--admin-text-muted)',
                                        marginTop: '0.25rem',
                                    }}
                                >
                                    {editingEmployee.employee_id}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingEmployee(null)}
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
                            onSubmit={submitEdit}
                            style={{ display: 'grid', gap: '0.85rem' }}
                        >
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
                                        First name
                                    </div>
                                    <input
                                        value={editForm.data.first_name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'first_name',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.first_name && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.first_name}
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
                                        Last name
                                    </div>
                                    <input
                                        value={editForm.data.last_name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'last_name',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.last_name && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.last_name}
                                        </div>
                                    )}
                                </div>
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
                                        Direct supervisor employee ID
                                    </div>
                                    <input
                                        value={
                                            editForm.data.supervisor_employee_id
                                        }
                                        onChange={(e) =>
                                            editForm.setData(
                                                'supervisor_employee_id',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.supervisor_employee_id && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {
                                                editForm.errors
                                                    .supervisor_employee_id
                                            }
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
                                        Education level
                                    </div>
                                    <input
                                        value={editForm.data.education_level}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'education_level',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.education_level && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.education_level}
                                        </div>
                                    )}
                                </div>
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
                                        Role family
                                    </div>
                                    <input
                                        value={editForm.data.role_family}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'role_family',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.role_family && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.role_family}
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
                                        Seniority level (1-5)
                                    </div>
                                    <input
                                        value={editForm.data.seniority_level}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'seniority_level',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="number"
                                        min="1"
                                        max="5"
                                    />
                                    {editForm.errors.seniority_level && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.seniority_level}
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
                                    Hire date
                                </div>
                                <input
                                    value={editForm.data.hire_date}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'hire_date',
                                            e.target.value,
                                        )
                                    }
                                    style={inputStyle}
                                    type="date"
                                />
                                {editForm.errors.hire_date && (
                                    <div
                                        style={{
                                            marginTop: '0.35rem',
                                            color: 'var(--admin-danger)',
                                            fontSize: '0.78rem',
                                        }}
                                    >
                                        {editForm.errors.hire_date}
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
                                        Middle name
                                    </div>
                                    <input
                                        value={editForm.data.middle_name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'middle_name',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.middle_name && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.middle_name}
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
                                        Email
                                    </div>
                                    <input
                                        value={editForm.data.email}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="email"
                                    />
                                    {editForm.errors.email && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.email}
                                        </div>
                                    )}
                                </div>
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
                                        Office
                                    </div>
                                    <input
                                        value={editForm.data.office}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'office',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.office && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.office}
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
                                        Position
                                    </div>
                                    <input
                                        value={editForm.data.position}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'position',
                                                e.target.value,
                                            )
                                        }
                                        style={inputStyle}
                                        type="text"
                                    />
                                    {editForm.errors.position && (
                                        <div
                                            style={{
                                                marginTop: '0.35rem',
                                                color: 'var(--admin-danger)',
                                                fontSize: '0.78rem',
                                            }}
                                        >
                                            {editForm.errors.position}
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
                                    Employment status
                                </div>
                                <select
                                    value={editForm.data.employment_status}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'employment_status',
                                            e.target.value,
                                        )
                                    }
                                    style={inputStyle}
                                >
                                    <option value="Active">Active</option>
                                    <option value="Inactive">Inactive</option>
                                    <option value="Separated">Separated</option>
                                </select>
                                {editForm.errors.employment_status && (
                                    <div
                                        style={{
                                            marginTop: '0.35rem',
                                            color: 'var(--admin-danger)',
                                            fontSize: '0.78rem',
                                        }}
                                    >
                                        {editForm.errors.employment_status}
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
                                    onClick={() => setEditingEmployee(null)}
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
                                    disabled={editForm.processing}
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
