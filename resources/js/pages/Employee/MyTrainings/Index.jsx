import { Link } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { CompetencyAssessment } from '@/components/CompetencyScale';
import TrainingNeedProbability from '@/components/TrainingNeedProbability';
import { EmptyState, PageHero, Panel, StatusPill } from '../Shared';

export default function Index({ recommendations, notifications, programs }) {
    const [showAllNotices, setShowAllNotices] = useState(false);
    const noticeItems = notifications ?? [];
    const visibleNotices = showAllNotices
        ? noticeItems
        : noticeItems.slice(0, 3);

    return (
        <AppLayout
            title="Training Recommendations"
            description="Employee / LNA Gap Analysis"
        >
            <div className="emp-page">
                <PageHero
                    kicker="RECOMMENDATIONS"
                    title="Training recommendations"
                    description="Your exact training recommendation, based on your reviewed learning needs."
                    href="/employee/training-applications"
                    action="Apply for training"
                />
                <section>
                    <Panel
                        title="Training Notices"
                        subtitle="Current reminders and required actions"
                        action={
                            noticeItems.length > 3 && (
                                <button
                                    className="emp-link"
                                    type="button"
                                    onClick={() =>
                                        setShowAllNotices((visible) => !visible)
                                    }
                                    aria-expanded={showAllNotices}
                                    style={{
                                        border: 0,
                                        padding: 0,
                                        background: 'transparent',
                                        cursor: 'pointer',
                                    }}
                                >
                                    {showAllNotices
                                        ? 'Show fewer'
                                        : `Show all (${noticeItems.length})`}
                                </button>
                            )
                        }
                    >
                        <div className="emp-list">
                            {noticeItems.length === 0 && (
                                <EmptyState
                                    title="No notices yet"
                                    text="Complete your LNA assessment to begin your learning path."
                                />
                            )}
                            {visibleNotices.map((item, index) => (
                                <div
                                    className="emp-item"
                                    key={`${item.title}-${index}`}
                                >
                                    <div className="emp-row">
                                        <StatusPill
                                            tone={
                                                item.type === 'warning'
                                                    ? 'warning'
                                                    : item.type === 'notice'
                                                      ? 'success'
                                                      : 'info'
                                            }
                                        >
                                            {item.title}
                                        </StatusPill>
                                    </div>
                                    <div
                                        className="emp-copy"
                                        style={{ marginTop: '.5rem' }}
                                    >
                                        {item.message}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Panel>
                </section>
                <Panel
                    title="Most Suitable Training"
                    subtitle="One top recommendation from your latest supervisor-reviewed LNA. The AI percentage estimates training need."
                >
                    <div className="training-recommendations">
                        {(recommendations ?? []).length === 0 && (
                            <EmptyState
                                title="No current training recommendation"
                                text="Your latest reviewed LNA must identify a high or moderate training need. Older assessments remain available in your records."
                            />
                        )}
                        {(recommendations ?? []).map((item) => (
                            <article
                                className="emp-item training-recommendation"
                                key={item.predictive_training_recommendation}
                            >
                                <header>
                                    <h2>
                                        {
                                            item.predictive_training_recommendation
                                        }
                                    </h2>
                                    <StatusPill
                                        tone={
                                            item.has_application
                                                ? 'success'
                                                : 'warning'
                                        }
                                    >
                                        {item.application_status}
                                    </StatusPill>
                                </header>
                                <div>
                                    <TrainingNeedProbability
                                        probability={
                                            item.training_need_probability
                                        }
                                    />
                                    <p className="emp-copy">
                                        <strong>Skills to develop:</strong>{' '}
                                        {item.prescriptive_skills_gap}
                                    </p>
                                    <CompetencyAssessment
                                        assessment={item.competency_assessment}
                                    />
                                    <p className="emp-muted">
                                        {item.training_type} ·{' '}
                                        {item.provider ||
                                            'Provider to be confirmed'}
                                        {item.reviewed_at &&
                                            ` · Reviewed ${item.reviewed_at}`}
                                    </p>
                                </div>
                                <footer>
                                    <Link
                                        className={
                                            item.has_application
                                                ? 'emp-button secondary'
                                                : 'emp-button'
                                        }
                                        href={
                                            item.has_application
                                                ? `/employee/training-applications/${item.application_id}`
                                                : `/employee/training-applications?lna_id=${item.lna_id}`
                                        }
                                        aria-label={`${item.has_application ? 'View application for' : 'Apply for'} ${item.predictive_training_recommendation}`}
                                    >
                                        {item.has_application
                                            ? 'View application'
                                            : 'Apply now'}
                                    </Link>
                                </footer>
                            </article>
                        ))}
                    </div>
                </Panel>
                <Panel
                    title="Published Training Programs"
                    subtitle="Catalog reference only. Your AI-selected training is shown above."
                >
                    <div className="emp-grid-3">
                        {(programs ?? []).length === 0 && (
                            <EmptyState
                                title="No current offerings"
                                text="Published programs with open seats will appear here."
                            />
                        )}
                        {(programs ?? []).map((program) => (
                            <article className="emp-item" key={program.id}>
                                <div className="emp-row">
                                    <StatusPill>{program.category}</StatusPill>
                                    <StatusPill tone="success">
                                        {program.remaining_slots} seats
                                    </StatusPill>
                                </div>
                                <h3
                                    className="emp-title"
                                    style={{ marginTop: '.65rem' }}
                                >
                                    {program.title}
                                </h3>
                                <p className="emp-copy">
                                    {program.provider ||
                                        'Provider to be confirmed'}
                                </p>
                                <p className="emp-muted">
                                    {program.start_date ||
                                        'Schedule to be confirmed'}
                                    {program.end_date
                                        ? ` to ${program.end_date}`
                                        : ''}{' '}
                                    · {program.delivery_mode}
                                    {program.venue ? ` · ${program.venue}` : ''}
                                </p>
                            </article>
                        ))}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
