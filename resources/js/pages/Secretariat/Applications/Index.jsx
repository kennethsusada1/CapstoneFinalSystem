import { useForm, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from '../Shared';

const toneFor = (status) =>
    status === 'processed'
        ? 'success'
        : status === 'returned'
          ? 'danger'
          : 'warning';

function ProcessForm({ application, programs, onSaved }) {
    const form = useForm({
        secretariat_status:
            application.secretariat_status === 'pending'
                ? 'processed'
                : application.secretariat_status,
        training_program_id: application.training_program_id
            ? String(application.training_program_id)
            : '',
        activity_status: ['ongoing', 'completed'].includes(application.status)
            ? application.status
            : '',
        process_remarks: application.process_remarks ?? '',
    });

    return (
        <form
            onSubmit={(event) => {
                event.preventDefault();
                form.patch(`/secretariat/applications/${application.id}`, {
                    preserveScroll: true,
                    onSuccess: (page) => {
                        const saved = page.props.applications?.find(
                            (item) => item.id === application.id,
                        );
                        if (saved) onSaved(saved);
                    },
                });
            }}
            className="sec-form"
            style={{
                marginTop: '.75rem',
                paddingTop: '.75rem',
                borderTop: '1px dashed var(--admin-border-strong)',
            }}
        >
            {Object.keys(form.errors).length > 0 && (
                <div className="sec-field full sec-error" aria-live="polite">
                    <p>
                        The processing result was not saved. Check the
                        following:
                    </p>
                    <ul>
                        {Object.entries(form.errors).map(([field, message]) => (
                            <li key={field}>{message}</li>
                        ))}
                    </ul>
                </div>
            )}
            <div className="sec-field">
                <label htmlFor={`processing-${application.id}`}>
                    Secretariat processing
                </label>
                <select
                    id={`processing-${application.id}`}
                    value={form.data.secretariat_status}
                    onChange={(event) =>
                        form.setData('secretariat_status', event.target.value)
                    }
                >
                    <option value="pending">Keep pending</option>
                    <option value="processed">
                        Mark reviewed / ready for L&D planning
                    </option>
                    <option value="returned">Return to employee</option>
                </select>
                {form.errors.secretariat_status && (
                    <span className="sec-error">
                        {form.errors.secretariat_status}
                    </span>
                )}
            </div>
            {!application.has_ld_plan && (
                <div className="sec-field full">
                    <label htmlFor={`program-${application.id}`}>
                        Schedule from published catalog
                    </label>
                    <select
                        id={`program-${application.id}`}
                        value={form.data.training_program_id}
                        onChange={(event) =>
                            form.setData(
                                'training_program_id',
                                event.target.value,
                            )
                        }
                    >
                        <option value="">
                            Keep the requested title and schedule later
                        </option>
                        {(programs ?? []).map((program) => (
                            <option key={program.id} value={program.id}>
                                {program.title} · {program.slots} seats ·{' '}
                                {program.schedule}
                            </option>
                        ))}
                    </select>
                    <span className="sec-muted">
                        Selecting a program records its provider and schedule on
                        this application. The program's remaining seat count is
                        enforced when saved.
                    </span>
                    {form.errors.training_program_id && (
                        <span className="sec-error">
                            {form.errors.training_program_id}
                        </span>
                    )}
                </div>
            )}
            {['ongoing', 'completed'].includes(application.status) && (
                <div className="sec-field">
                    <label htmlFor={`activity-${application.id}`}>
                        Approved activity status
                    </label>
                    <select
                        id={`activity-${application.id}`}
                        value={form.data.activity_status}
                        onChange={(event) =>
                            form.setData('activity_status', event.target.value)
                        }
                    >
                        <option value="ongoing">Ongoing</option>
                        <option value="completed">Completed</option>
                    </select>
                </div>
            )}
            <div className="sec-field">
                <label htmlFor={`remarks-${application.id}`}>
                    Remarks{' '}
                    {form.data.secretariat_status === 'returned'
                        ? '(required)'
                        : '(optional)'}
                </label>
                <textarea
                    id={`remarks-${application.id}`}
                    required={form.data.secretariat_status === 'returned'}
                    rows="3"
                    value={form.data.process_remarks}
                    onChange={(event) =>
                        form.setData('process_remarks', event.target.value)
                    }
                    placeholder="Validation notes, requirements, or coordination details"
                />
                {form.errors.process_remarks && (
                    <span className="sec-error">
                        {form.errors.process_remarks}
                    </span>
                )}
            </div>
            <div className="sec-field full">
                <button className="sec-button" disabled={form.processing}>
                    {form.processing ? 'Saving...' : 'Save processing result'}
                </button>
            </div>
        </form>
    );
}

export default function Index({
    applications,
    programs,
    initialQueue,
    highlightedApplicationId,
}) {
    const { props } = usePage();
    const [activeQueue, setActiveQueue] = useState(initialQueue || 'pending');
    const [query, setQuery] = useState('');
    const [expanded, setExpanded] = useState(highlightedApplicationId || null);
    const pendingTab = useRef(null);
    const reviewedTab = useRef(null);
    const filtered = (applications ?? []).filter((item) => {
        const haystack =
            `${item.employee_name} ${item.employee_id} ${item.office} ${item.training_title} ${item.training_type}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
    });
    const pendingApplications = filtered.filter(
        (item) => item.secretariat_status === 'pending',
    );
    const reviewedApplications = filtered.filter((item) =>
        ['processed', 'returned'].includes(item.secretariat_status),
    );
    const visible =
        activeQueue === 'pending' ? pendingApplications : reviewedApplications;

    const changeQueue = (queue) => {
        setActiveQueue(queue);
        setExpanded(null);
    };

    const focusQueue = (queue) => {
        (queue === 'pending' ? pendingTab : reviewedTab).current?.focus();
    };
    const navigateQueues = (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
            return;
        event.preventDefault();
        const queue =
            event.key === 'Home'
                ? 'pending'
                : event.key === 'End'
                  ? 'reviewed'
                  : activeQueue === 'pending'
                    ? 'reviewed'
                    : 'pending';
        changeQueue(queue);
        focusQueue(queue);
    };
    const processingSaved = (saved) => {
        const queue =
            saved.secretariat_status === 'pending' ? 'pending' : 'reviewed';
        setActiveQueue(queue);
        setExpanded(saved.id);
        focusQueue(queue);
    };

    return (
        <AppLayout
            title="Training Applications"
            description="Secretariat / Application Processing"
        >
            <div className="sec-page">
                <PageHero
                    kicker="APPLICATION INBOX"
                    title="Training applications"
                    description="Confirm the supervisor-reviewed LNA basis, record Secretariat remarks, then move processed requests into Learning and Development Plan preparation for HRDC."
                    href="/secretariat/ld-plans"
                    action="Prepare L&D Plans"
                />
                {props?.flash?.success && (
                    <div className="sec-success" role="status">
                        {props.flash.success}
                    </div>
                )}
                <section className="sec-stats">
                    <StatCard
                        label="All Requests"
                        value={(applications ?? []).length}
                    />
                    <StatCard
                        label="Pending Processing"
                        value={
                            (applications ?? []).filter(
                                (item) => item.secretariat_status === 'pending',
                            ).length
                        }
                        color="#facc15"
                    />
                    <StatCard
                        label="Processed"
                        value={
                            (applications ?? []).filter(
                                (item) =>
                                    item.secretariat_status === 'processed',
                            ).length
                        }
                        color="#38bdf8"
                    />
                    <StatCard
                        label="With L&D Plan"
                        value={
                            (applications ?? []).filter(
                                (item) => item.has_ld_plan,
                            ).length
                        }
                        color="#34d399"
                    />
                </section>
                <Panel
                    title={
                        activeQueue === 'pending'
                            ? 'For Review'
                            : 'Reviewed Employee Requests'
                    }
                    subtitle={
                        activeQueue === 'pending'
                            ? 'Employee requests waiting for Secretariat processing'
                            : 'Processed and returned employee requests'
                    }
                    action={
                        <div className="sec-search">
                            <input
                                aria-label="Search employee or training"
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                placeholder="Search employee or training"
                            />
                        </div>
                    }
                >
                    <div
                        className="sec-queue-tabs"
                        role="tablist"
                        aria-label="Employee request queues"
                        onKeyDown={navigateQueues}
                    >
                        <button
                            type="button"
                            role="tab"
                            id="pending-applications-tab"
                            ref={pendingTab}
                            tabIndex={activeQueue === 'pending' ? 0 : -1}
                            aria-selected={activeQueue === 'pending'}
                            className={
                                activeQueue === 'pending' ? 'is-active' : ''
                            }
                            onClick={() => changeQueue('pending')}
                        >
                            <span>For Review</span>
                            <strong>{pendingApplications.length}</strong>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            id="reviewed-applications-tab"
                            ref={reviewedTab}
                            tabIndex={activeQueue === 'reviewed' ? 0 : -1}
                            aria-selected={activeQueue === 'reviewed'}
                            className={
                                activeQueue === 'reviewed' ? 'is-active' : ''
                            }
                            onClick={() => changeQueue('reviewed')}
                        >
                            <span>Reviewed</span>
                            <strong>{reviewedApplications.length}</strong>
                        </button>
                    </div>
                    <div
                        className="sec-list"
                        role="tabpanel"
                        tabIndex={visible.length === 0 ? 0 : -1}
                        aria-labelledby={
                            activeQueue === 'pending'
                                ? 'pending-applications-tab'
                                : 'reviewed-applications-tab'
                        }
                    >
                        {visible.length === 0 && (
                            <EmptyState
                                icon={
                                    activeQueue === 'pending'
                                        ? 'bi-clipboard2-check'
                                        : 'bi-archive'
                                }
                                title={
                                    activeQueue === 'pending'
                                        ? 'No employee requests for review'
                                        : 'No reviewed employee requests yet'
                                }
                                text={
                                    query.trim()
                                        ? 'Try a different employee name or training title.'
                                        : activeQueue === 'pending'
                                          ? 'New employee requests will appear here.'
                                          : 'Processed requests will be stored here.'
                                }
                            />
                        )}
                        {visible.map((item) => (
                            <article className="sec-item" key={item.id}>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setExpanded(
                                            expanded === item.id
                                                ? null
                                                : item.id,
                                        )
                                    }
                                    style={{
                                        width: '100%',
                                        padding: 0,
                                        border: 0,
                                        background: 'transparent',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                    }}
                                    aria-expanded={expanded === item.id}
                                >
                                    <div className="sec-row">
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '.65rem',
                                            }}
                                        >
                                            <div>
                                                <div className="sec-title">
                                                    {item.employee_name}
                                                </div>
                                                <div className="sec-muted">
                                                    {item.employee_id} ·{' '}
                                                    {item.office ||
                                                        'Office unassigned'}
                                                </div>
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '.55rem',
                                            }}
                                        >
                                            <StatusPill
                                                tone={toneFor(
                                                    item.secretariat_status,
                                                )}
                                            >
                                                {item.secretariat_status}
                                            </StatusPill>
                                        </div>
                                    </div>
                                    <div
                                        className="sec-title"
                                        style={{ marginTop: '.65rem' }}
                                    >
                                        {item.training_title}
                                    </div>
                                    <div
                                        className="sec-muted"
                                        style={{ marginTop: '.2rem' }}
                                    >
                                        {item.training_type} ·{' '}
                                        {item.provider ||
                                            'Provider not specified'}
                                    </div>
                                    <span className="disclosure-label">
                                        {expanded === item.id
                                            ? 'Hide details'
                                            : 'Show details'}
                                    </span>
                                </button>
                                {expanded === item.id && (
                                    <>
                                        <div
                                            className="sec-item"
                                            style={{
                                                marginTop: '.7rem',
                                                background:
                                                    'rgba(56,189,248,.04)',
                                            }}
                                        >
                                            <div className="sec-muted">
                                                SUPERVISOR-EVALUATED LNA BASIS
                                            </div>
                                            <div
                                                className="sec-title"
                                                style={{ marginTop: '.35rem' }}
                                            >
                                                {item.lna_focus_area ||
                                                    'Legacy application without linked LNA'}
                                            </div>
                                            <p className="sec-copy">
                                                {item.supervisor_remarks ||
                                                    'No supervisor remarks recorded.'}
                                            </p>
                                            <div className="sec-muted">
                                                {item.supervisor_reviewed_by
                                                    ? `Evaluated by ${item.supervisor_reviewed_by}`
                                                    : 'Reviewer not recorded'}
                                                {item.has_ld_plan
                                                    ? ' · L&D Plan already created'
                                                    : ''}
                                            </div>
                                        </div>
                                        {item.request_details && <div className="sec-item" style={{ marginTop: '.7rem' }}><div className="sec-muted">INVITATIONAL TRAINING REQUEST</div><dl className="sec-copy">{Object.entries(item.request_details).filter(([, value]) => value !== null && value !== '').map(([key, value]) => <div key={key} style={{ marginTop: '.45rem' }}><dt className="sec-muted">{key.replaceAll('_', ' ').toUpperCase()}</dt><dd>{Array.isArray(value) ? value.join(', ') : String(value)}</dd></div>)}</dl></div>}
                                        <ProcessForm
                                            application={item}
                                            programs={programs}
                                            onSaved={processingSaved}
                                        />
                                    </>
                                )}
                            </article>
                        ))}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
