import { Link } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from './Shared';

const toneFor = (status) =>
    status === 'completed' || status === 'received'
        ? 'success'
        : status === 'ongoing'
          ? 'info'
          : status === 'rejected'
            ? 'danger'
            : 'warning';

export default function Dashboard({
    stats,
    recentApplications,
    recentPlans,
    programs,
    activityMix,
}) {
    return (
        <AppLayout
            title="Secretariat Dashboard"
            description="Secretariat / Learning Operations"
        >
            <div className="sec-page">
                <PageHero
                    kicker="SECRETARIAT"
                    title="Learning operations"
                    description="Process applications, coordinate training, and manage development plans."
                    href="/secretariat/applications"
                    action="Process applications"
                />
                <section className="sec-stats">
                    <StatCard
                        label="Training Requests"
                        value={stats?.requests ?? 0}
                    />
                    <StatCard
                        label="Pending Processing"
                        value={stats?.pending_requests ?? 0}
                        color="#facc15"
                    />
                    <StatCard
                        label="Approved Activities"
                        value={stats?.approved_activities ?? 0}
                        color="#38bdf8"
                    />
                    <StatCard
                        label="LAP Received"
                        value={stats?.lap_received ?? 0}
                        color="#34d399"
                    />
                </section>
                <section className="portal-dashboard-grid">
                    <Panel
                        title="Recent Application Requests"
                        subtitle="Latest employee submissions awaiting Secretariat action"
                        action={
                            <Link
                                href="/secretariat/applications"
                                className="sec-button secondary"
                            >
                                Open inbox
                            </Link>
                        }
                    >
                        <div className="sec-list">
                            {(recentApplications ?? []).length === 0 && (
                                <EmptyState
                                    title="No application requests"
                                    text="Employee training applications will appear here."
                                />
                            )}
                            {(recentApplications ?? []).map((item) => (
                                <div className="sec-item" key={item.id}>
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
                                                    {item.office ||
                                                        item.employee_id}
                                                </div>
                                            </div>
                                        </div>
                                        <StatusPill tone={toneFor(item.status)}>
                                            {item.status}
                                        </StatusPill>
                                    </div>
                                    <div
                                        className="sec-title"
                                        style={{ marginTop: '.6rem' }}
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
                                </div>
                            ))}
                        </div>
                    </Panel>
                    <Panel
                        title="Activity Portfolio"
                        subtitle="Current training workflow distribution"
                    >
                        <div className="sec-list">
                            {(activityMix ?? []).map((item) => (
                                <div className="sec-item" key={item.label}>
                                    <div className="sec-row">
                                        <span className="sec-copy">
                                            {item.label}
                                        </span>
                                        <strong className="sec-title">
                                            {item.value}
                                        </strong>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>
                </section>
                <section className="sec-grid-2">
                    <Panel
                        title="Employee LAP Intake"
                        subtitle="Recent post-training Learning Action Plans"
                        action={
                            <Link
                                href="/secretariat/lap-submissions"
                                className="sec-button secondary"
                            >
                                Receive plans
                            </Link>
                        }
                    >
                        <div className="sec-list">
                            {(recentPlans ?? []).length === 0 && (
                                <EmptyState
                                    title="No LAP submissions"
                                    text="Submitted employee action plans will appear here."
                                />
                            )}
                            {(recentPlans ?? []).map((plan) => (
                                <div className="sec-item" key={plan.id}>
                                    <div className="sec-row">
                                        <div>
                                            <div className="sec-title">
                                                {plan.employee_name}
                                            </div>
                                            <div className="sec-muted">
                                                {plan.training_title}
                                            </div>
                                        </div>
                                        <StatusPill
                                            tone={toneFor(plan.receipt_status)}
                                        >
                                            {plan.receipt_status}
                                        </StatusPill>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>
                    <Panel
                        title="Published Training Schedule"
                        subtitle="Live programs with available seats"
                    >
                        <div className="sec-list">
                            {(programs ?? []).slice(0, 3).map((program) => (
                                <div className="sec-item" key={program.id}>
                                    <div className="sec-row">
                                        <StatusPill tone="info">
                                            {program.category}
                                        </StatusPill>
                                        <span className="sec-muted">
                                            {program.schedule}
                                        </span>
                                    </div>
                                    <div
                                        className="sec-title"
                                        style={{ marginTop: '.55rem' }}
                                    >
                                        {program.title}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>
                </section>
            </div>
        </AppLayout>
    );
}
