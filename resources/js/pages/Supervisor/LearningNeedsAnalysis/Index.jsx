import { useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import CompetencyScale, {
    CompetencyAssessment,
    CompetencyRatingOptions,
} from '@/components/CompetencyScale';
import TrainingNeedProbability from '@/components/TrainingNeedProbability';

const card = {
    background: 'var(--admin-card)',
    border: '1px solid var(--admin-border)',
    borderRadius: 'var(--admin-radius)',
};

const statusColors = {
    submitted: {
        color: 'var(--admin-warning)',
        background: 'rgba(250,204,21,0.12)',
        border: 'rgba(250,204,21,0.28)',
    },
    reviewed: {
        color: 'var(--admin-success)',
        background: 'rgba(16,185,129,0.12)',
        border: 'rgba(16,185,129,0.28)',
    },
    returned: {
        color: 'var(--admin-danger)',
        background: 'rgba(239,68,68,0.12)',
        border: 'rgba(239,68,68,0.28)',
    },
};

const supervisorAssessmentMethods = [
    'Supervisor Assessment',
    'Questionnaire',
    'Feedback',
    'Observation',
    'Reflection',
    'Customer Feedback',
    'Performance Review',
    'Performance Evaluation (MPOR)',
];

const skillGroups = [
    {
        title: 'Functional Competencies',
        items: [
            'Communication Skills',
            'Public Speaking',
            'Negotiation Skills',
            'Presentation Skills',
            'Technical Writing',
            'Active Listening',
        ],
    },
    {
        title: 'Interpersonal Competencies',
        items: [
            'Teamwork',
            'Behavioral Management',
            'Client-relationship Management',
        ],
    },
    {
        title: 'Ethical and Professional Competencies',
        items: [
            'Integrity and Honesty',
            'Adherence to legal and regulatory requirements',
            'Professionalism',
        ],
    },
    {
        title: 'Leadership Competencies',
        items: [
            'Team Management',
            'Conflict Resolution',
            'Delegation',
            'Motivation and Coaching',
        ],
    },
    {
        title: 'Adaptability Competencies',
        items: ['Flexibility', 'Resilience', 'Stress Management'],
    },
    {
        title: 'Problem Solving and Decision Making',
        items: [
            'Analytical Thinking',
            'Creative Thinking',
            'Critical Thinking',
            'Troubleshooting',
            'Innovation',
        ],
    },
    {
        title: 'Organizational Competencies',
        items: [
            'Time Management',
            'Multitasking',
            'Compliance and Risk Awareness',
            'Resource Management',
            'Strategic Planning',
            'Project Planning and Scheduling',
        ],
    },
];

const skillOrder = skillGroups.flatMap((group) => group.items);

function ReviewForm({ entry, supervisorName }) {
    const submittedSkills = entry.skill_assessments ?? {};
    const skills = skillGroups
        .flatMap((group) => group.items)
        .filter((skill) =>
            Object.prototype.hasOwnProperty.call(submittedSkills, skill),
        );
    const supervisorRatings = Object.fromEntries(
        skills.map((skill) => [
            skill,
            entry.supervisor_skill_assessments?.[skill] ?? 'N/A',
        ]),
    );

    const form = useForm({
        status: ['reviewed', 'returned'].includes(entry.status)
            ? entry.status
            : 'reviewed',
        review_remarks: entry.review_remarks ?? '',
        supervisor_skill_assessments: supervisorRatings,
        supervisor_assessment_methods: entry.supervisor_assessment_methods ?? [
            'Supervisor Assessment',
        ],
        supervisor_signature:
            entry.supervisor_signature ?? supervisorName ?? '',
        supervisor_signed_on:
            entry.supervisor_signed_on ??
            new Date().toLocaleDateString('en-CA'),
    });

    const toggleMethod = (method) => {
        const methods = form.data.supervisor_assessment_methods.includes(method)
            ? form.data.supervisor_assessment_methods.filter(
                  (item) => item !== method,
              )
            : [...form.data.supervisor_assessment_methods, method];
        form.setData('supervisor_assessment_methods', methods);
    };

    const submit = (event) => {
        event.preventDefault();
        form.patch(`/supervisor/lna-reviews/${entry.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <form onSubmit={submit} className="lna-review-form">
            <div>
                <label htmlFor={`decision-${entry.id}`}>
                    Supervisor decision
                </label>
                <select
                    id={`decision-${entry.id}`}
                    value={form.data.status}
                    onChange={(event) =>
                        form.setData('status', event.target.value)
                    }
                >
                    <option value="reviewed">Mark as reviewed</option>
                    <option value="returned">Return to employee</option>
                </select>
            </div>
            <div className="lna-review-wide">
                <label>
                    Supervisor's Assessment of Employee's Competencies
                </label>
                <CompetencyScale />
                <div className="lna-supervisor-ratings">
                    {skillGroups.map((group) => {
                        const groupSkills = group.items.filter((skill) =>
                            skills.includes(skill),
                        );

                        if (groupSkills.length === 0) return null;

                        return (
                            <section
                                className="lna-supervisor-group"
                                key={group.title}
                            >
                                <h3>{group.title}</h3>
                                <div className="lna-supervisor-group-list">
                                    {groupSkills.map((skill) => (
                                        <div
                                            className="lna-supervisor-rating"
                                            key={skill}
                                        >
                                            <span>{skill}</span>
                                            <select
                                                aria-label={`${skill} supervisor assessment`}
                                                value={
                                                    form.data
                                                        .supervisor_skill_assessments[
                                                        skill
                                                    ] ?? 'N/A'
                                                }
                                                onChange={(event) =>
                                                    form.setData(
                                                        'supervisor_skill_assessments',
                                                        {
                                                            ...form.data
                                                                .supervisor_skill_assessments,
                                                            [skill]:
                                                                event.target
                                                                    .value,
                                                        },
                                                    )
                                                }
                                            >
                                                <CompetencyRatingOptions />
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>
                {form.errors.supervisor_skill_assessments && (
                    <div className="lna-error">
                        {form.errors.supervisor_skill_assessments}
                    </div>
                )}
            </div>
            <div className="lna-review-wide">
                <label>Supervisor Assessment Methods</label>
                <div className="lna-method-list">
                    {supervisorAssessmentMethods.map((method) => (
                        <label key={method} className="lna-method">
                            <input
                                type="checkbox"
                                checked={form.data.supervisor_assessment_methods.includes(
                                    method,
                                )}
                                onChange={() => toggleMethod(method)}
                            />
                            <span>{method}</span>
                        </label>
                    ))}
                </div>
                {form.errors.supervisor_assessment_methods && (
                    <div className="lna-error">
                        {form.errors.supervisor_assessment_methods}
                    </div>
                )}
            </div>
            <div>
                <label htmlFor={`remarks-${entry.id}`}>
                    Supervisor remarks{' '}
                    {form.data.status === 'returned'
                        ? '(required)'
                        : '(optional)'}
                </label>
                <textarea
                    id={`remarks-${entry.id}`}
                    value={form.data.review_remarks}
                    onChange={(event) =>
                        form.setData('review_remarks', event.target.value)
                    }
                    placeholder="Add clear feedback or next steps for the employee."
                />
                {form.errors.review_remarks && (
                    <div className="lna-error">
                        {form.errors.review_remarks}
                    </div>
                )}
            </div>
            <div>
                <label htmlFor={`signature-${entry.id}`}>
                    Name of Supervisor
                </label>
                <input
                    id={`signature-${entry.id}`}
                    value={form.data.supervisor_signature}
                    onChange={(event) =>
                        form.setData('supervisor_signature', event.target.value)
                    }
                    placeholder="Type supervisor name"
                />
                {form.errors.supervisor_signature && (
                    <div className="lna-error">
                        {form.errors.supervisor_signature}
                    </div>
                )}
            </div>
            <div>
                <label htmlFor={`signed-on-${entry.id}`}>Date</label>
                <input
                    id={`signed-on-${entry.id}`}
                    type="date"
                    value={form.data.supervisor_signed_on}
                    onChange={(event) =>
                        form.setData('supervisor_signed_on', event.target.value)
                    }
                />
                {form.errors.supervisor_signed_on && (
                    <div className="lna-error">
                        {form.errors.supervisor_signed_on}
                    </div>
                )}
            </div>
            <button type="submit" disabled={form.processing}>
                {form.processing ? 'Saving...' : 'Save Review'}
            </button>
        </form>
    );
}

function SupervisorAnalytics({ entry }) {
    const recommendation = entry.primary_recommendation;
    const modelVersion =
        entry.analytics_model_version || 'rule-based-ratings-v1';

    return (
        <section
            className="lna-analytics-panel"
            aria-label="LNA analytics summary"
        >
            <div className="lna-analytics-header">
                <div className="lna-analytics-title">
                    <span>LNA ANALYTICS</span>
                </div>
                <div className="lna-analytics-model">{modelVersion}</div>
            </div>

            <CompetencyAssessment assessment={entry.competency_assessment} />
            {recommendation?.predictive_training_recommendation ? (
                <article className="sup-item training-recommendation">
                    <header>
                        <h3>
                            Most suitable training:{' '}
                            {recommendation.predictive_training_recommendation}
                        </h3>
                    </header>
                    <div>
                        <TrainingNeedProbability
                            probability={
                                recommendation.training_need_probability
                            }
                        />
                        <p className="sup-copy">
                            <strong>Skills to develop:</strong>{' '}
                            {recommendation.prescriptive_skills_gap}
                        </p>
                    </div>
                </article>
            ) : (
                <div className="lna-analytics-empty">
                    {entry.training_needed === false
                        ? 'No immediate training need was identified from the reviewed ratings.'
                        : entry.training_needed === true
                          ? 'A training need was identified, but there are not enough validated model records to rank a program.'
                          : 'There are not enough valid ratings to determine a training need.'}
                </div>
            )}
            <div className="lna-analytics-footer">
                {entry.training_needed
                    ? 'Training need flagged for supervisor and HRDC planning.'
                    : 'No immediate training need was flagged.'}{' '}
                · Model: {modelVersion}
            </div>
        </section>
    );
}

export default function Index({
    teamOffice,
    supervisorName,
    summary,
    lnaEntries,
}) {
    const { props } = usePage();
    const [query, setQuery] = useState('');
    const [activeQueue, setActiveQueue] = useState('pending');
    const [expandedId, setExpandedId] = useState(null);
    const success = props?.flash?.success;

    const filteredEntries = (lnaEntries ?? []).filter((entry) => {
        const haystack =
            `${entry.employee_name} ${entry.employee_id} ${entry.focus_area}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
    });
    const pendingEntries = filteredEntries.filter(
        (entry) => entry.status === 'submitted',
    );
    const reviewedEntries = filteredEntries.filter((entry) =>
        ['reviewed', 'returned'].includes(entry.status),
    );
    const visibleEntries =
        activeQueue === 'pending' ? pendingEntries : reviewedEntries;

    const changeQueue = (queue) => {
        setActiveQueue(queue);
        setExpandedId(null);
    };

    return (
        <AppLayout
            title="LNA Reviews"
            description={`Supervisor / ${teamOffice ?? 'Team'}`}
        >
            <div className="lna-review-page">
                <section className="lna-hero">
                    <div>
                        <div className="lna-kicker">SUPERVISOR REVIEW</div>
                        <h1>Learning needs reviews</h1>
                        <p>
                            Review employee LNA responses, validate their
                            competency needs, and provide clear development
                            feedback.
                        </p>
                    </div>
                </section>

                {success && <div className="lna-success">{success}</div>}

                <section className="lna-summary-grid">
                    {[
                        ['Assessments', summary?.total_assessments ?? 0],
                        ['Employees', summary?.employees_assessed ?? 0],
                        ['High Priority', summary?.high_priority ?? 0],
                        ['Pending Review', summary?.pending_review ?? 0],
                    ].map(([label, value]) => (
                        <div key={label} style={card} className="lna-metric">
                            <div>
                                <span>{label}</span>
                                <strong>{value}</strong>
                            </div>
                        </div>
                    ))}
                    <div style={card} className="lna-completion">
                        <div>
                            <strong>Review completion</strong>
                            <span>
                                {summary?.reviewed ?? 0} reviewed,{' '}
                                {summary?.returned ?? 0} returned
                            </span>
                            <div className="lna-completion-progress">
                                <progress
                                    max="100"
                                    value={summary?.completion_rate ?? 0}
                                    aria-label="LNA review completion"
                                />
                                <span>{summary?.completion_rate ?? 0}%</span>
                            </div>
                        </div>
                    </div>
                </section>

                <section style={card} className="lna-workspace">
                    <div className="lna-toolbar">
                        <div>
                            <h2>
                                {activeQueue === 'pending'
                                    ? 'For Review'
                                    : 'Reviewed LNA'}
                            </h2>
                            <p>
                                {activeQueue === 'pending'
                                    ? 'Submitted employee assessments waiting for supervisor review'
                                    : 'Completed and returned employee LNA review records'}
                            </p>
                        </div>
                        <div className="lna-filters">
                            <div className="lna-search">
                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    aria-label="Search employee or focus area"
                                    placeholder="Search employee or focus area"
                                />
                            </div>
                        </div>
                    </div>

                    <div
                        className="lna-queue-tabs"
                        role="group"
                        aria-label="LNA review queues"
                    >
                        <button
                            type="button"

                            aria-pressed={activeQueue === 'pending'}
                            className={
                                activeQueue === 'pending' ? 'is-active' : ''
                            }
                            onClick={() => changeQueue('pending')}
                        >
                            <span>For Review</span>
                            <strong>{pendingEntries.length}</strong>
                        </button>
                        <button
                            type="button"

                            aria-pressed={activeQueue === 'reviewed'}
                            className={
                                activeQueue === 'reviewed' ? 'is-active' : ''
                            }
                            onClick={() => changeQueue('reviewed')}
                        >
                            <span>Reviewed LNA</span>
                            <strong>{reviewedEntries.length}</strong>
                        </button>
                    </div>

                    <div className="lna-entry-list">
                        {visibleEntries.length === 0 && (
                            <div className="lna-empty">
                                <strong>
                                    {activeQueue === 'pending'
                                        ? 'No LNA assessments waiting for review'
                                        : 'No reviewed LNA records yet'}
                                </strong>
                                <span>
                                    {query.trim()
                                        ? 'Try a different employee name, ID, or focus area.'
                                        : activeQueue === 'pending'
                                          ? 'New employee submissions will appear here.'
                                          : 'Completed supervisor reviews will be stored here.'}
                                </span>
                            </div>
                        )}
                        {visibleEntries.map((entry) => {
                            const isExpanded = expandedId === entry.id;
                            const statusStyle =
                                statusColors[entry.status] ??
                                statusColors.submitted;

                            return (
                                <article
                                    key={entry.id}
                                    className={`lna-entry${isExpanded ? 'is-expanded' : ''}`}
                                >
                                    <button
                                        type="button"
                                        className="lna-entry-header"
                                        aria-expanded={isExpanded}
                                        onClick={() =>
                                            setExpandedId(
                                                isExpanded ? null : entry.id,
                                            )
                                        }
                                    >
                                        <div className="lna-person">
                                            <strong>
                                                {entry.employee_name}
                                            </strong>
                                            <span>
                                                {entry.position || 'Employee'} ·{' '}
                                                {entry.employee_id ||
                                                    'No employee ID'}
                                            </span>
                                        </div>
                                        <div className="lna-focus">
                                            <span>Focus area</span>
                                            <strong>{entry.focus_area}</strong>
                                        </div>
                                        <span
                                            className="lna-priority"
                                            data-priority={entry.priority_level}
                                        >
                                            {entry.priority_level} priority
                                        </span>
                                        <span
                                            className="lna-status"
                                            style={{
                                                color: statusStyle.color,
                                                background:
                                                    statusStyle.background,
                                                borderColor: statusStyle.border,
                                            }}
                                        >
                                            {entry.status}
                                        </span>
                                        <span className="disclosure-label">
                                            {isExpanded
                                                ? 'Hide details'
                                                : 'Show details'}
                                        </span>
                                    </button>

                                    {isExpanded && (
                                        <div className="lna-entry-body">
                                            <div className="lna-assessment-grid">
                                                <div>
                                                    <span>Core functions</span>
                                                    <p>
                                                        {entry.core_functions
                                                            ?.filter(Boolean)
                                                            .join('; ') ||
                                                            'Not provided'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span>
                                                        Support functions
                                                    </span>
                                                    <p>
                                                        {entry.support_functions
                                                            ?.filter(Boolean)
                                                            .join('; ') ||
                                                            'Not provided'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span>Submission date</span>
                                                    <p>
                                                        {entry.submitted_on ||
                                                            'Not recorded'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span>
                                                        Preferred learning
                                                        methods
                                                    </span>
                                                    <p>
                                                        {entry.preferred_learning_methods?.join(
                                                            ', ',
                                                        ) || 'Not provided'}
                                                        {entry.preferred_learning_methods_other
                                                            ? `: ${entry.preferred_learning_methods_other}`
                                                            : ''}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span>
                                                        Employee assessment
                                                        methods
                                                    </span>
                                                    <p>
                                                        {entry.assessment_methods?.join(
                                                            ', ',
                                                        ) || 'Not provided'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span>
                                                        Employee signature
                                                    </span>
                                                    <p>
                                                        {entry.employee_signature ||
                                                            'Not provided'}
                                                    </p>
                                                </div>
                                            </div>

                                            {Object.keys(
                                                entry.skill_assessments ?? {},
                                            ).length > 0 && (
                                                <div className="lna-employee-ratings">
                                                    <div className="lna-section-heading">
                                                        <span>
                                                            Employee
                                                            Self-Assessment
                                                        </span>
                                                        <strong>
                                                            Read-only reference
                                                            from submitted LNA
                                                        </strong>
                                                    </div>
                                                    <div className="lna-rating-reference">
                                                        {skillOrder
                                                            .filter((skill) =>
                                                                Object.prototype.hasOwnProperty.call(
                                                                    entry.skill_assessments,
                                                                    skill,
                                                                ),
                                                            )
                                                            .map((skill) => (
                                                                <div
                                                                    key={skill}
                                                                >
                                                                    <span>
                                                                        {skill}
                                                                    </span>
                                                                    <strong>
                                                                        {
                                                                            entry
                                                                                .skill_assessments[
                                                                                skill
                                                                            ]
                                                                        }
                                                                    </strong>
                                                                </div>
                                                            ))}
                                                    </div>
                                                </div>
                                            )}

                                            {entry.reviewed_at && (
                                                <div className="lna-review-history">
                                                    Last reviewed by{' '}
                                                    {entry.reviewed_by ||
                                                        'Supervisor'}{' '}
                                                    on {entry.reviewed_at}
                                                    {entry.review_remarks
                                                        ? `: ${entry.review_remarks}`
                                                        : ''}
                                                </div>
                                            )}
                                            {entry.status === 'reviewed' && (
                                                <SupervisorAnalytics
                                                    entry={entry}
                                                />
                                            )}
                                            {activeQueue === 'pending' && (
                                                <ReviewForm
                                                    entry={entry}
                                                    supervisorName={
                                                        supervisorName
                                                    }
                                                />
                                            )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
