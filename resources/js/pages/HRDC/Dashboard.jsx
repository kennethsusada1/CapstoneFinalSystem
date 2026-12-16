import { Link } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from './Shared';

const tone = (status) =>
    status === 'approved'
        ? 'success'
        : status === 'disapproved'
          ? 'danger'
          : 'warning';

export default function Dashboard({
    stats,
    recentPlans,
    pendingPrograms,
    decisionMix,
}) {
    return (
        <AppLayout
            title="HRDC Dashboard"
            description="HRDC / Review and Approval"
        >
            <div className="hr-page">
                <PageHero
                    kicker="HUMAN RESOURCE DEVELOPMENT COUNCIL"
                    title="Plan review and approval"
                    description="Review development plans and record decisions on proposed training programs."
                    href="/hrdc/ld-plans"
                    action="Open L&D Plan inbox"
                />
                <section className="hr-stats">
                    <StatCard
                        label="Submitted Plans"
                        value={stats?.submitted_plans ?? 0}
                    />
                    <StatCard
                        label="Plans for Review"
                        value={stats?.pending_plans ?? 0}
                        color="#facc15"
                    />
                    <StatCard
                        label="Pending Programs"
                        value={stats?.pending_programs ?? 0}
                        color="#38bdf8"
                    />
                    <StatCard
                        label="Approved Programs"
                        value={stats?.approved_programs ?? 0}
                        color="#34d399"
                    />
                </section>
                <section className="portal-dashboard-grid">
                    <Panel
                        title="Recently Submitted L&D Plans"
                        subtitle="Plans received from Secretariat"
                        action={
                            <Link
                                className="hr-button secondary"
                                href="/hrdc/ld-plans"
                            >
                                View inbox
                            </Link>
                        }
                    >
                        <div className="hr-list">
                            {(recentPlans ?? []).length === 0 && (
                                <EmptyState
                                    title="No submitted plans"
                                    text="Secretariat submissions will appear here."
                                />
                            )}
                            {(recentPlans ?? []).map((plan) => (
                                <Link
                                    href={`/hrdc/ld-plans/${plan.id}`}
                                    className="hr-item"
                                    style={{ textDecoration: 'none' }}
                                    key={plan.id}
                                >
                                    <div className="hr-row">
                                        <div>
                                            <div className="hr-title">
                                                {plan.title}
                                            </div>
                                            <div className="hr-muted">
                                                {plan.planning_year} ·{' '}
                                                {plan.submitted_by}
                                            </div>
                                        </div>
                                        <StatusPill
                                            tone={tone(plan.review_status)}
                                        >
                                            {plan.review_status}
                                        </StatusPill>
                                    </div>
                                    <div
                                        className="hr-muted"
                                        style={{ marginTop: '.45rem' }}
                                    >
                                        {plan.program_count} proposed programs ·{' '}
                                        {plan.pending_count} pending
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </Panel>
                    <Panel
                        title="Decision Portfolio"
                        subtitle="Program approval distribution"
                    >
                        <div className="hr-list">
                            {(decisionMix ?? []).map((item) => (
                                <div className="hr-item" key={item.label}>
                                    <div className="hr-row">
                                        <span className="hr-copy">
                                            {item.label}
                                        </span>
                                        <strong className="hr-title">
                                            {item.value}
                                        </strong>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>
                </section>
                <Panel
                    title="Pending Program Decisions"
                    subtitle="Proposed training programs awaiting HRDC action"
                    action={
                        <Link
                            className="hr-button secondary"
                            href="/hrdc/program-approvals"
                        >
                            Review all programs
                        </Link>
                    }
                >
                    <div className="hr-grid-3">
                        {(pendingPrograms ?? []).length === 0 && (
                            <EmptyState
                                title="No pending programs"
                                text="All proposed programs have decisions."
                            />
                        )}
                        {(pendingPrograms ?? []).map((program) => (
                            <div className="hr-item" key={program.id}>
                                <div className="hr-row">
                                    <StatusPill tone="warning">
                                        {program.status}
                                    </StatusPill>
                                    <span className="hr-muted">
                                        {program.planning_year}
                                    </span>
                                </div>
                                <div
                                    className="hr-title"
                                    style={{ marginTop: '.6rem' }}
                                >
                                    {program.title}
                                </div>
                                <div
                                    className="hr-muted"
                                    style={{ marginTop: '.25rem' }}
                                >
                                    {program.plan_title}
                                </div>
                            </div>
                        ))}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
