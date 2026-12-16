import { useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from '../Shared';

const tone = (status) => status === 'approved' ? 'success' : status === 'disapproved' ? 'danger' : 'warning';

const queueDetails = {
    proposed: {
        title: 'Proposed Training Programs',
        subtitle: 'Programs from submitted L&D Plans waiting for an HRDC decision',
        emptyTitle: 'No proposed programs awaiting approval',
        emptyText: 'New proposed training programs will appear here.',
        emptyIcon: 'bi-clipboard2-check',
    },
    approved: {
        title: 'Approved Training Programs',
        subtitle: 'Programs authorized by HRDC for Secretariat implementation',
        emptyTitle: 'No approved training programs yet',
        emptyText: 'Programs approved by HRDC will be stored here.',
        emptyIcon: 'bi-patch-check',
    },
    disapproved: {
        title: 'Disapproved Training Programs',
        subtitle: 'Programs not authorized by HRDC, including the recorded rationale',
        emptyTitle: 'No disapproved training programs',
        emptyText: 'Programs disapproved by HRDC will be stored here.',
        emptyIcon: 'bi-x-octagon',
    },
};

function DecisionForm({ program }) {
    const form = useForm({
        status: program.status,
        review_remarks: program.review_remarks ?? '',
    });

    const submit = (event) => {
        event.preventDefault();
        form.patch(`/hrdc/program-approvals/${program.id}`, { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className="hr-form" style={{ marginTop: '.75rem', paddingTop: '.75rem', borderTop: '1px dashed var(--admin-border-strong)' }}>
            <div className="hr-field">
                <label>HRDC decision</label>
                <select value={form.data.status} onChange={(event) => form.setData('status', event.target.value)}>
                    <option value="pending">Keep pending</option>
                    <option value="approved">Approve program</option>
                    <option value="disapproved">Disapprove program</option>
                </select>
            </div>
            <div className="hr-field">
                <label>Review remarks {form.data.status === 'disapproved' ? '(required)' : '(optional)'}</label>
                <textarea
                    rows="3"
                    value={form.data.review_remarks}
                    onChange={(event) => form.setData('review_remarks', event.target.value)}
                    placeholder="Record rationale, conditions, or required revisions."
                />
                {form.errors.review_remarks && <span className="hr-error">{form.errors.review_remarks}</span>}
            </div>
            <div className="hr-field full">
                <button className="hr-button" disabled={form.processing}>

                    {form.processing ? 'Saving...' : 'Save HRDC decision'}
                </button>
            </div>
        </form>
    );
}

export default function Index({ programs }) {
    const { props } = usePage();
    const [activeQueue, setActiveQueue] = useState('proposed');
    const [expanded, setExpanded] = useState(null);
    const proposedPrograms = (programs ?? []).filter((item) => item.status === 'pending');
    const approvedPrograms = (programs ?? []).filter((item) => item.status === 'approved');
    const disapprovedPrograms = (programs ?? []).filter((item) => item.status === 'disapproved');
    const visible = activeQueue === 'proposed'
        ? proposedPrograms
        : activeQueue === 'approved'
            ? approvedPrograms
            : disapprovedPrograms;
    const currentQueue = queueDetails[activeQueue];

    const changeQueue = (queue) => {
        setActiveQueue(queue);
        setExpanded(null);
    };

    return (
        <AppLayout title="Program Approvals" description="HRDC / Proposed Training Programs">
            <div className="hr-page">
                <PageHero
                    kicker="PROGRAM DECISION BOARD"
                    title="Program approvals"
                    description="Evaluate each proposed training program, record an approval or disapproval decision, and maintain clear rationale for Secretariat implementation."
                    href="/hrdc/ld-plans"
                    action="Review source plans"
                />
                {props?.flash?.success && <div className="hr-success">{props.flash.success}</div>}

                <section className="hr-stats">
                    <StatCard label="All Programs" value={(programs ?? []).length} />
                    <StatCard label="Pending" value={proposedPrograms.length} color="#facc15" />
                    <StatCard label="Approved" value={approvedPrograms.length} color="#34d399" />
                    <StatCard label="Disapproved" value={disapprovedPrograms.length} color="#f87171" />
                </section>

                <Panel title={currentQueue.title} subtitle={currentQueue.subtitle}>
                    <div className="hr-program-tabs" role="tablist" aria-label="Training program decision queues">
                        <button type="button" role="tab" aria-selected={activeQueue === 'proposed'} className={activeQueue === 'proposed' ? 'is-active' : ''} onClick={() => changeQueue('proposed')}>

                            <span>Proposed Programs</span>
                            <strong>{proposedPrograms.length}</strong>
                        </button>
                        <button type="button" role="tab" aria-selected={activeQueue === 'approved'} className={activeQueue === 'approved' ? 'is-active' : ''} onClick={() => changeQueue('approved')}>

                            <span>Approved Programs</span>
                            <strong>{approvedPrograms.length}</strong>
                        </button>
                        <button type="button" role="tab" aria-selected={activeQueue === 'disapproved'} className={activeQueue === 'disapproved' ? 'is-active' : ''} onClick={() => changeQueue('disapproved')}>

                            <span>Disapproved</span>
                            <strong>{disapprovedPrograms.length}</strong>
                        </button>
                    </div>

                    <div className="hr-list">
                        {visible.length === 0 && <EmptyState icon={currentQueue.emptyIcon} title={currentQueue.emptyTitle} text={currentQueue.emptyText} />}
                        {visible.map((program) => (
                            <article className="hr-item" key={program.id}>
                                <button type="button" onClick={() => setExpanded(expanded === program.id ? null : program.id)} style={{ width: '100%', padding: 0, border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer' }} aria-expanded={expanded === program.id}>
                                    <div className="hr-row">
                                        <div>
                                            <div className="hr-title">{program.title}</div>
                                            <div className="hr-muted">{program.plan_title} / {program.planning_year}</div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
                                            <StatusPill tone={tone(program.status)}>{program.status}</StatusPill>

                                        </div>
                                    </div>
                                    <div className="hr-muted" style={{ marginTop: '.4rem' }}>Submitted by {program.submitted_by}</div>
                                <span className="disclosure-label">{expanded === program.id ? 'Hide details' : 'Show details'}</span></button>
                                {expanded === program.id && <DecisionForm program={program} />}
                            </article>
                        ))}
                    </div>
                </Panel>
            </div>


        </AppLayout>
    );
}
