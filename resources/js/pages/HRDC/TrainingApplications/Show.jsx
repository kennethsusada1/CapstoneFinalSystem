import { Link } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { PageHero, Panel, StatusPill } from '../Shared';

export default function Show({ application }) {
    return (
        <AppLayout
            title="Reviewed Training Application"
            description="HRDC / Secretariat Review"
        >
            <div className="hr-page">
                <PageHero
                    kicker="SECRETARIAT REVIEW"
                    title={application.training_title}
                    description={`${application.employee_name} · ${application.employee_id || 'Employee'} · ${application.office || 'Office not specified'}`}
                    href="/hrdc/ld-plans"
                    action="L&D Plan Inbox"
                />
                <section className="hr-grid-2">
                    <Panel
                        title="Secretariat Review"
                        subtitle="Reviewed training application"
                    >
                        <StatusPill tone="success">
                            Reviewed by Secretariat
                        </StatusPill>
                        <p className="hr-muted">
                            {application.processed_at || 'Review recorded'}
                        </p>
                        <p className="hr-copy">
                            {application.process_remarks ||
                                'The Secretariat has reviewed this training application.'}
                        </p>
                        {application.plan_id ? (
                            <Link
                                className="hr-button"
                                href={`/hrdc/ld-plans/${application.plan_id}`}
                            >
                                Open L&D Plan
                            </Link>
                        ) : (
                            <p className="hr-copy">
                                The Secretariat is preparing the L&D Plan.
                                Program approval becomes available when the plan
                                is submitted to HRDC.
                            </p>
                        )}
                    </Panel>
                    <Panel
                        title="Application Details"
                        subtitle="Training and supervisor endorsement"
                    >
                        <dl className="hr-copy">
                            <dt>Training type</dt>
                            <dd>{application.training_type}</dd>
                            <dt>Provider</dt>
                            <dd>{application.provider || 'To be confirmed'}</dd>
                            <dt>Schedule</dt>
                            <dd>
                                {application.start_date || 'To be confirmed'}
                                {application.end_date
                                    ? ` to ${application.end_date}`
                                    : ''}
                            </dd>
                            <dt>LNA focus area</dt>
                            <dd>
                                {application.lna_focus_area || 'Not recorded'}
                            </dd>
                            <dt>Supervisor</dt>
                            <dd>
                                {application.supervisor_name || 'Not recorded'}
                            </dd>
                            <dt>Supervisor remarks</dt>
                            <dd>
                                {application.supervisor_remarks ||
                                    'No remarks recorded'}
                            </dd>
                        </dl>
                    </Panel>
                </section>
            </div>
        </AppLayout>
    );
}
