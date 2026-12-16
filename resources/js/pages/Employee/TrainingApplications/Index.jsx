import { Link, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import TrainingNeedProbability from '@/components/TrainingNeedProbability';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from '../Shared';

const label = (item) =>
    item.status === 'ongoing'
        ? 'HRDC Approved'
        : item.status === 'completed'
          ? 'Completed'
          : item.status === 'rejected'
            ? 'HRDC Disapproved'
            : item.secretariat_status === 'processed'
              ? 'Preparing L&D Plan'
              : item.secretariat_status === 'returned'
                ? 'Returned by Secretariat'
                : 'With Secretariat';
const tone = (status) =>
    status === 'completed' || status === 'ongoing'
        ? 'success'
        : status === 'rejected'
          ? 'danger'
          : 'info';

export default function Index({ trainings, recommendations, selectedLnaId }) {
    const { props } = usePage();
    const form = useForm({ lna_id: selectedLnaId || '' });
    const selectedRecommendation = (recommendations ?? []).find(
        (item) => String(item.lna_id) === String(form.data.lna_id),
    );
    const submit = (event) => {
        event.preventDefault();
        form.post('/employee/training-applications', {
            onSuccess: () => form.reset(),
        });
    };
    const counts = {
        review: (trainings ?? []).filter((item) => item.status === 'applied')
            .length,
        approved: (trainings ?? []).filter((item) => item.status === 'ongoing')
            .length,
        completed: (trainings ?? []).filter(
            (item) => item.status === 'completed',
        ).length,
    };

    return (
        <AppLayout
            title="Training Applications"
            description="Employee / Application Tracking"
        >
            <div className="emp-page">
                <PageHero
                    kicker="TRAINING REQUESTS"
                    title="Training applications"
                    description="Choose a supervisor-reviewed recommendation to start the approval process."
                    href="/employee/recommendations"
                    action="View recommendations"
                />
                {props?.flash?.success && (
                    <div className="emp-success">{props.flash.success}</div>
                )}
                <section className="emp-grid-3">
                    <StatCard
                        label="On Review"
                        value={counts.review}
                        color="#38bdf8"
                    />
                    <StatCard
                        label="Approved / Ongoing"
                        value={counts.approved}
                        color="#facc15"
                    />
                    <StatCard
                        label="Completed"
                        value={counts.completed}
                        color="#4ade80"
                    />
                </section>
                <section>
                    <Panel
                        title="Submit Training Application"
                        subtitle="Request a supervisor-reviewed LNA recommendation"
                    >
                        <form className="emp-form" onSubmit={submit}>
                            <div className="emp-field full">
                                <label htmlFor="recommended-training">
                                    Supervisor-reviewed recommendation
                                </label>
                                <select
                                    id="recommended-training"
                                    required
                                    value={form.data.lna_id}
                                    onChange={(event) =>
                                        form.setData(
                                            'lna_id',
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="">
                                        Select a reviewed LNA recommendation
                                    </option>
                                    {(recommendations ?? []).map((item) => (
                                        <option
                                            key={item.lna_id}
                                            value={item.lna_id}
                                        >
                                            {
                                                item.predictive_training_recommendation
                                            }{' '}
                                            ({item.focus_area})
                                        </option>
                                    ))}
                                </select>
                                {form.errors.lna_id && (
                                    <span className="emp-error">
                                        {form.errors.lna_id}
                                    </span>
                                )}
                            </div>
                            {selectedRecommendation && (
                                <div className="emp-field full">
                                    <TrainingNeedProbability
                                        probability={
                                            selectedRecommendation.training_need_probability
                                        }
                                    />
                                    <p className="emp-copy">
                                        Skills to develop:{' '}
                                        {
                                            selectedRecommendation.prescriptive_skills_gap
                                        }
                                    </p>
                                </div>
                            )}
                            {(recommendations ?? []).length === 0 && (
                                <div className="emp-field full">
                                    <p className="emp-copy">
                                        No new recommendation is available.
                                        Existing applications are listed below.
                                    </p>
                                </div>
                            )}
                            <div className="emp-field full">
                                <div className="emp-copy">
                                    The Secretariat confirms the provider and
                                    schedule against the published training
                                    catalog before preparing the L&amp;D Plan.
                                </div>
                            </div>
                            <div className="emp-field full">
                                <button
                                    className="emp-button"
                                    disabled={
                                        form.processing || !form.data.lna_id
                                    }
                                >
                                    {form.processing
                                        ? 'Submitting...'
                                        : 'Submit to Secretariat'}
                                </button>
                            </div>
                        </form>
                    </Panel>
                </section>
                <Panel
                    title="Submitted Applications"
                    subtitle="Current processing and approval progress"
                >
                    <div className="emp-table-wrap">
                        <table className="emp-table">
                            <thead>
                                <tr>
                                    <th>Training</th>
                                    <th>Type / Provider</th>
                                    <th>Schedule</th>
                                    <th>Progress</th>
                                    <th>Workflow Status</th>
                                    <th>Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(trainings ?? []).map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <strong>
                                                {item.training_title}
                                            </strong>
                                            <div className="emp-muted">
                                                {item.office ||
                                                    'Office not specified'}
                                            </div>
                                        </td>
                                        <td>
                                            {item.training_type}
                                            <div className="emp-muted">
                                                {item.provider ||
                                                    'Provider pending'}
                                            </div>
                                        </td>
                                        <td>
                                            {item.start_date || 'TBA'}
                                            {item.end_date
                                                ? ` to ${item.end_date}`
                                                : ''}
                                            <div className="emp-muted">
                                                {item.delivery_mode ||
                                                    'Mode TBA'}
                                                {item.venue
                                                    ? ` · ${item.venue}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td style={{ minWidth: 150 }}>
                                            <div className="emp-progress">
                                                <span
                                                    style={{
                                                        width: `${item.progress_percent}%`,
                                                    }}
                                                />
                                            </div>
                                            <div
                                                className="emp-muted"
                                                style={{ marginTop: '.3rem' }}
                                            >
                                                {item.progress_percent}%
                                            </div>
                                        </td>
                                        <td>
                                            <StatusPill
                                                tone={tone(item.status)}
                                            >
                                                {label(item)}
                                            </StatusPill>
                                        </td>
                                        <td>
                                            <Link
                                                className="emp-link"
                                                href={`/employee/training-applications/${item.id}`}
                                            >
                                                Open record
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {(trainings ?? []).length === 0 && (
                            <EmptyState
                                title="No training applications"
                                text="A supervisor-endorsed recommendation is required before applying."
                            />
                        )}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
