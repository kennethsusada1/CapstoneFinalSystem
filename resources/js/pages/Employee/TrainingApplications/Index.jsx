import { Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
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

export default function Index({ trainings, recommendations, selectedLnaId, employeeProfile }) {
    const { props } = usePage();
    const [activeModal, setActiveModal] = useState(null);
    const form = useForm({ lna_id: selectedLnaId || '' });
    const returnedInvitation = (trainings ?? []).find((item) => item.training_type === 'Invitational' && item.secretariat_status === 'returned');
    const returnedDetails = returnedInvitation?.request_details ?? {};
    const invitational = useForm({ training_application_id: returnedInvitation?.id || '', training_title: returnedDetails.training_title || '', venue: returnedDetails.venue || '', start_date: returnedDetails.start_date || '', end_date: returnedDetails.end_date || '', provider: returnedDetails.provider || '', position_title: returnedDetails.position_title || employeeProfile?.position || '', designation: returnedDetails.designation || '', educational_background: returnedDetails.educational_background || employeeProfile?.education_level || '', current_function: returnedDetails.current_function || '', training_relevance: returnedDetails.training_relevance || '', recent_training_title: returnedDetails.recent_training_title || '', recent_training_date_venue: returnedDetails.recent_training_date_venue || '', lap_submission_date: returnedDetails.lap_submission_date || '', lap_implementation_timeline: returnedDetails.lap_implementation_timeline || '', request_purpose: returnedDetails.request_purpose || [], request_purpose_other: returnedDetails.request_purpose_other || '', registration_fee: returnedDetails.registration_fee || '', registration_details: returnedDetails.registration_details || '', transportation_cost: returnedDetails.transportation_cost || '', transportation_mode: returnedDetails.transportation_mode || '', accommodation_cost: returnedDetails.accommodation_cost || '', number_of_days: returnedDetails.number_of_days || '', food_cost: returnedDetails.food_cost || '', number_of_meals: returnedDetails.number_of_meals || '', materials_cost: returnedDetails.materials_cost || '', cost_details: returnedDetails.cost_details || '', total_cost: returnedDetails.total_cost || '' });
    const selectedRecommendation = (recommendations ?? []).find(
        (item) => String(item.lna_id) === String(form.data.lna_id),
    );
    const submit = (event) => {
        event.preventDefault();
        form.post('/employee/training-applications', {
            onSuccess: () => {
                form.reset();
                setActiveModal(null);
            },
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
                    description="Submit an in-house request from your LNA or request approval for an invitational training."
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
                <section className="emp-grid-2">
                    <Panel title="In-house training" subtitle="Apply through a supervisor-reviewed LNA">
                        <p className="emp-copy">Choose this when your training need comes from your LNA assessment.</p>
                        <button className="emp-button" type="button" onClick={() => setActiveModal('inhouse')}>In-house training</button>
                    </Panel>
                    <Panel title="Invitational training" subtitle="Request approval for an external invitation">
                        <p className="emp-copy">Enter the course, job relevance, request purpose, and estimated costs.</p>
                        <button className="emp-button" type="button" onClick={() => setActiveModal('invitational')}>{returnedInvitation ? 'Review and resubmit returned request' : 'Invitational training'}</button>
                    </Panel>
                </section>
                {activeModal === 'inhouse' && <div className="sys-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveModal(null); }}><section className="sys-modal-card" role="dialog" aria-modal="true" aria-labelledby="inhouse-title"><div className="portal-heading"><h2 id="inhouse-title">In-house training application</h2><button className="emp-button" type="button" onClick={() => setActiveModal(null)}>Close</button></div>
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
                </section></section></div>}
                {activeModal === 'invitational' && <div className="sys-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveModal(null); }}><section className="sys-modal-card" style={{ maxWidth: 900 }} role="dialog" aria-modal="true" aria-labelledby="invitational-title"><div className="portal-heading"><div><h2 id="invitational-title">Training Request Form</h2><p>Provincial Government of Davao del Sur · Invitational training</p></div><button className="emp-button" type="button" onClick={() => setActiveModal(null)}>Close</button></div>
                    <form className="emp-form" onSubmit={(event) => { event.preventDefault(); invitational.post('/employee/training-applications/invitational', { onSuccess: () => { invitational.reset(); invitational.setData('training_application_id', ''); setActiveModal(null); } }); }}>
                        {returnedInvitation && <p className="emp-copy full">The Secretariat returned this request. Review the saved details, make corrections, and resubmit it through the same approval flow.</p>}
                        <h3 className="emp-field full">I. Employee profile</h3>
                        <div className="emp-field"><label>Name</label><div className="emp-copy">{employeeProfile?.name || '—'}</div></div><div className="emp-field"><label>ID number</label><div className="emp-copy">{employeeProfile?.employee_id || '—'}</div></div><div className="emp-field"><label>Department / Office</label><div className="emp-copy">{employeeProfile?.office || '—'}</div></div><div className="emp-field"><label>Division</label><div className="emp-copy">—</div></div>
                        <Field form={invitational} name="position_title" label="Position title"/><Field form={invitational} name="designation" label="Designation (if applicable)"/><Field form={invitational} name="educational_background" label="Educational background"/><Field form={invitational} name="current_function" label="Brief description of current function" full textarea/>
                        <h3 className="emp-field full">II. Training program / conference / seminar</h3>
                        <Field form={invitational} name="training_title" label="Course title" required/><Field form={invitational} name="venue" label="Venue" required/><Field form={invitational} name="start_date" label="Date from" type="date" required/><Field form={invitational} name="end_date" label="Date to" type="date"/><Field form={invitational} name="provider" label="Training firm / source / resource speaker" required full/>
                        <Field form={invitational} name="training_relevance" label="III. Relevance to current job function" full textarea required/>
                        <h3 className="emp-field full">IV. Recent training attended and LAP</h3>
                        <Field form={invitational} name="recent_training_title" label="Recent course title"/><Field form={invitational} name="recent_training_date_venue" label="Date / venue"/><Field form={invitational} name="lap_submission_date" label="Date LAP submitted" type="date"/><Field form={invitational} name="lap_implementation_timeline" label="LAP implementation timeline"/>
                        <fieldset className="emp-field full"><legend>Request is for (select all that apply)</legend>{[['rlcd_compliance','RLCD compliance requirement'],['licensing_accreditation','Licensing / accreditation'],['cpd','Continuing Professional Development (CPD)'],['official_time','Official time only'],['others','Others']].map(([value,label]) => <label key={value} style={{ display:'inline-flex', gap:'.4rem', margin:'.35rem .8rem .35rem 0' }}><input type="checkbox" checked={invitational.data.request_purpose.includes(value)} onChange={(event) => invitational.setData('request_purpose', event.target.checked ? [...invitational.data.request_purpose,value] : invitational.data.request_purpose.filter((item) => item !== value))}/>{label}</label>)}<Field form={invitational} name="request_purpose_other" label="Specify other purpose"/></fieldset>
                        <h3 className="emp-field full">V. Estimated costs</h3>
                        <Field form={invitational} name="registration_fee" label="Registration fee" type="number"/><Field form={invitational} name="registration_details" label="Details"/><Field form={invitational} name="transportation_cost" label="Transportation" type="number"/><Field form={invitational} name="transportation_mode" label="Mode of transportation"/><Field form={invitational} name="accommodation_cost" label="Accommodation" type="number"/><Field form={invitational} name="number_of_days" label="Number of days" type="number"/><Field form={invitational} name="food_cost" label="Food" type="number"/><Field form={invitational} name="number_of_meals" label="Number of meals" type="number"/><Field form={invitational} name="materials_cost" label="Materials" type="number"/><Field form={invitational} name="cost_details" label="Specific details"/><Field form={invitational} name="total_cost" label="Total cost" type="number"/>
                        {Object.keys(invitational.errors).length > 0 && <p className="emp-error full">Please review the form fields and correct any errors.</p>}<div className="emp-field full"><button className="emp-button" disabled={invitational.processing}>{invitational.processing ? 'Submitting...' : 'Submit invitational request'}</button></div>
                    </form>
                </section></div>}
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
                                text="Your in-house and invitational training requests will appear here."
                            />
                        )}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}

function Field({ form, name, label, type = 'text', required = false, full = false, textarea = false }) {
    return (
        <div className={`emp-field ${full ? 'full' : ''}`}>
            <label htmlFor={name}>{label}</label>
            {textarea ? (
                <textarea id={name} required={required} value={form.data[name]} onChange={(event) => form.setData(name, event.target.value)} />
            ) : (
                <input id={name} type={type} required={required} value={form.data[name]} onChange={(event) => form.setData(name, event.target.value)} />
            )}
            {form.errors[name] && <span className="emp-error">{form.errors[name]}</span>}
        </div>
    );
}
