import { useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import CompetencyScale, {
    CompetencyRatingOptions,
    CompetencyAssessment,
} from '@/components/CompetencyScale';
import { EmptyState, PageHero, Panel, StatusPill } from '../Shared';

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

const learningMethods = [
    ['Mentorship/Coaching', 'Mentorship / Coaching'],
    [
        'Self-paced Learning',
        'Self-paced Learning (e-learning, reading materials)',
    ],
    ['Workshops/Seminars/Trainings', 'Workshops / Seminars / Trainings'],
    ['Others', 'Others'],
];

const assessmentMethods = [
    'Employee Self-Assessment',
    'Questionnaire',
    'Feedback',
    'Observation',
    'Reflection',
    'Customer Feedback',
    'Performance Review',
    'Performance Evaluation (MPOR)',
];

const emptySkills = Object.fromEntries(
    skillGroups.flatMap((group) => group.items.map((skill) => [skill, 'N/A'])),
);

function FieldError({ error }) {
    return error ? <span className="emp-error">{error}</span> : null;
}

function CheckboxList({ items, selected, onChange, namePrefix }) {
    const toggle = (value) => {
        onChange(
            selected.includes(value)
                ? selected.filter((item) => item !== value)
                : [...selected, value],
        );
    };

    return (
        <div className="lna-checkbox-list">
            {items.map(([value, label]) => (
                <label key={value} className="lna-check">
                    <input
                        name={namePrefix}
                        type="checkbox"
                        checked={selected.includes(value)}
                        onChange={() => toggle(value)}
                    />
                    <span>{label}</span>
                </label>
            ))}
        </div>
    );
}

export default function Index({ lnaEntries, employeeProfile }) {
    const { props } = usePage();
    const latestAssessment = (lnaEntries ?? []).find(
        (item) => item.status === 'reviewed' && item.competency_assessment,
    );
    const form = useForm({
        workbook_form: true,
        core_functions: ['', '', '', '', '', ''],
        support_functions: ['', '', '', ''],
        skill_assessments: emptySkills,
        preferred_learning_methods: [],
        preferred_learning_methods_other: '',
        assessment_methods: ['Employee Self-Assessment'],
        employee_signature: employeeProfile?.name ?? '',
    });

    const setListValue = (field, index, value) => {
        const next = [...form.data[field]];
        next[index] = value;
        form.setData(field, next);
    };

    const setSkillRating = (skill, value) => {
        form.setData('skill_assessments', {
            ...form.data.skill_assessments,
            [skill]: value,
        });
    };

    const submit = (event) => {
        event.preventDefault();
        form.post('/employee/learning-needs-analysis', {
            preserveScroll: true,
            onSuccess: () =>
                form.reset(
                    'core_functions',
                    'support_functions',
                    'skill_assessments',
                    'preferred_learning_methods',
                    'preferred_learning_methods_other',
                    'assessment_methods',
                ),
        });
    };

    return (
        <AppLayout
            title="Learning Needs Analysis"
            description="Employee / Learning Needs Analysis"
        >
            <div className="emp-page">
                <PageHero
                    kicker="LEARNING NEEDS ANALYSIS"
                    title="Learning needs assessment"
                    description="Complete the employee sections of the official LNA form. Supervisor recommendations are handled separately and are not part of this submission."
                    href="/employee/recommendations"
                    action="View training recommendations"
                />

                {props?.flash?.success && (
                    <div className="emp-success">{props.flash.success}</div>
                )}

                <Panel
                    title="Employee Information"
                    subtitle="These details are shown on your LNA form"
                >
                    <div className="lna-profile-grid">
                        <div>
                            <span>Name</span>
                            <strong>
                                {employeeProfile?.name || 'Not available'}
                            </strong>
                        </div>
                        <div>
                            <span>Position</span>
                            <strong>
                                {employeeProfile?.position || 'Not available'}
                            </strong>
                        </div>
                        <div>
                            <span>Department</span>
                            <strong>
                                {employeeProfile?.department || 'Not available'}
                            </strong>
                        </div>
                        <div>
                            <span>Employee ID</span>
                            <strong>
                                {employeeProfile?.employee_id ||
                                    'Not available'}
                            </strong>
                        </div>
                        <div>
                            <span>Date</span>
                            <strong>
                                {new Date().toLocaleDateString('en-CA')}
                            </strong>
                        </div>
                    </div>
                </Panel>

                {latestAssessment && (
                    <Panel title="Latest reviewed competency results">
                        <CompetencyAssessment
                            assessment={latestAssessment.competency_assessment}
                        />
                    </Panel>
                )}
                <form onSubmit={submit} className="lna-workbook-form">
                    <Panel
                        title="1. Current Job Responsibilities"
                        subtitle="List your current core and support functions."
                    >
                        <div className="lna-responsibility-grid">
                            <div>
                                <h3>Core Functions</h3>
                                {form.data.core_functions.map(
                                    (value, index) => (
                                        <div
                                            className="lna-numbered-field"
                                            key={`core-${index}`}
                                        >
                                            <span>{index + 1}</span>
                                            <input
                                                value={value}
                                                onChange={(event) =>
                                                    setListValue(
                                                        'core_functions',
                                                        index,
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Describe a core function"
                                            />
                                        </div>
                                    ),
                                )}
                                <FieldError
                                    error={form.errors['core_functions.0']}
                                />
                            </div>
                            <div>
                                <h3>Support Functions</h3>
                                {form.data.support_functions.map(
                                    (value, index) => (
                                        <div
                                            className="lna-numbered-field"
                                            key={`support-${index}`}
                                        >
                                            <span>{index + 1}</span>
                                            <input
                                                value={value}
                                                onChange={(event) =>
                                                    setListValue(
                                                        'support_functions',
                                                        index,
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Describe a support function"
                                            />
                                        </div>
                                    ),
                                )}
                                <FieldError
                                    error={form.errors['support_functions.0']}
                                />
                            </div>
                        </div>
                    </Panel>

                    <Panel
                        title="2. Skills Assessment"
                        subtitle="Use the competency scale below. Select N/A for skills that do not apply."
                    >
                        <CompetencyScale />
                        <div className="lna-skills-table">
                            {skillGroups.map((group) => (
                                <div
                                    key={group.title}
                                    className="lna-skill-group"
                                >
                                    <h3>{group.title}</h3>
                                    {group.items.map((skill) => (
                                        <div
                                            className="lna-skill-row"
                                            key={skill}
                                        >
                                            <strong>{skill}</strong>
                                            <select
                                                aria-label={`${skill} employee assessment`}
                                                value={
                                                    form.data.skill_assessments[
                                                        skill
                                                    ]
                                                }
                                                onChange={(event) =>
                                                    setSkillRating(
                                                        skill,
                                                        event.target.value,
                                                    )
                                                }
                                            >
                                                <CompetencyRatingOptions />
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                        <FieldError error={form.errors.skill_assessments} />
                    </Panel>

                    <Panel
                        title="3. Preferred Learning Methods"
                        subtitle="Select the ways you prefer to learn."
                    >
                        <CheckboxList
                            items={learningMethods}
                            selected={form.data.preferred_learning_methods}
                            onChange={(value) =>
                                form.setData(
                                    'preferred_learning_methods',
                                    value,
                                )
                            }
                            namePrefix="preferred_learning_methods"
                        />
                        {form.data.preferred_learning_methods.includes(
                            'Others',
                        ) && (
                            <div className="lna-other-field">
                                <label htmlFor="preferred_learning_methods_other">
                                    Please specify other method
                                </label>
                                <input
                                    id="preferred_learning_methods_other"
                                    value={
                                        form.data
                                            .preferred_learning_methods_other
                                    }
                                    onChange={(event) =>
                                        form.setData(
                                            'preferred_learning_methods_other',
                                            event.target.value,
                                        )
                                    }
                                />
                                <FieldError
                                    error={
                                        form.errors
                                            .preferred_learning_methods_other
                                    }
                                />
                            </div>
                        )}
                    </Panel>

                    <Panel
                        title="4. Assessment Methods"
                        subtitle="Select the methods that may support your employee self-assessment. Supervisor assessment is intentionally excluded."
                    >
                        <CheckboxList
                            items={assessmentMethods.map((method) => [
                                method,
                                method,
                            ])}
                            selected={form.data.assessment_methods}
                            onChange={(value) =>
                                form.setData('assessment_methods', value)
                            }
                            namePrefix="assessment_methods"
                        />
                    </Panel>

                    <Panel
                        title="Employee Confirmation"
                        subtitle="Confirm the employee portion of this LNA before submitting."
                    >
                        <div className="lna-signature-field">
                            <label htmlFor="employee_signature">
                                Employee Signature / Typed Name
                            </label>
                            <input
                                id="employee_signature"
                                value={form.data.employee_signature}
                                onChange={(event) =>
                                    form.setData(
                                        'employee_signature',
                                        event.target.value,
                                    )
                                }
                                placeholder="Type your name as your signature"
                            />
                            <FieldError
                                error={form.errors.employee_signature}
                            />
                        </div>
                        <div className="lna-submit-row">
                            <span>
                                Your responses will be submitted for the next
                                workflow step.
                            </span>
                            <button
                                className="emp-button"
                                disabled={form.processing}
                            >
                                {form.processing
                                    ? 'Submitting...'
                                    : 'Submit Employee LNA'}
                            </button>
                        </div>
                    </Panel>
                </form>

                <Panel
                    title="Submission History"
                    subtitle="Your completed employee LNA submissions"
                >
                    <div className="emp-table-wrap">
                        <table className="emp-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>IPCR Rating</th>
                                    <th>Preferred Learning</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(lnaEntries ?? []).map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.submitted_on || 'Draft'}</td>
                                        <td>
                                            {item.ipcr_rating || 'Not provided'}
                                        </td>
                                        <td>
                                            {(
                                                item.preferred_learning_methods ??
                                                []
                                            ).join(', ') || 'Not provided'}
                                        </td>
                                        <td>
                                            <StatusPill
                                                tone={
                                                    item.status === 'returned'
                                                        ? 'danger'
                                                        : item.status ===
                                                            'reviewed'
                                                          ? 'success'
                                                          : 'info'
                                                }
                                            >
                                                {item.status}
                                            </StatusPill>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {(lnaEntries ?? []).length === 0 && (
                            <EmptyState
                                title="No LNA submissions"
                                text="Your completed employee forms will be listed here."
                            />
                        )}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
