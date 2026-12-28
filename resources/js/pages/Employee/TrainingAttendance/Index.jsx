import { useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from '../Shared';

const localToday = () => {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
};

function AttendanceProofForm({ training }) {
    const today = localToday();
    const initialDate = training.start_date && today < training.start_date
        ? training.start_date
        : training.end_date && today > training.end_date
          ? training.end_date
          : today;
    const form = useForm({ attendance_date: initialDate, proof: null });
    const entries = training.attendance_submissions ?? [];
    const selectedSubmission = entries.find((entry) => entry.attendance_date === form.data.attendance_date);
    const selectedDateConfirmed = Boolean(selectedSubmission?.confirmed_at);
    const canUploadOnDate = Boolean(form.data.attendance_date) && form.data.attendance_date <= today;
    const submit = (event) => {
        event.preventDefault();
        form.post(`/employee/training-applications/${training.id}/attendance-proof`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.setData('proof', null),
        });
    };

    return (
        <article className="emp-item">
            <div className="emp-row">
                <div>
                    <h2 className="emp-title">{training.training_title}</h2>
                    <p className="emp-muted">{training.training_type} · {training.provider || 'Provider not specified'}</p>
                </div>
                <StatusPill tone={training.status === 'completed' ? 'success' : 'info'}>{training.status}</StatusPill>
            </div>
            <p className="emp-copy" style={{ marginTop: '.5rem' }}>
                Training period: {training.start_date || 'Start date not set'}{training.end_date ? ` to ${training.end_date}` : ''}{training.venue ? ` · ${training.venue}` : ''}
            </p>
            <div style={{ marginTop: '.85rem' }}>
                <strong className="emp-title">Daily attendance proofs</strong>
                <p className="emp-copy">Upload a separate photo each day you attend, then continue submitting daily until the training ends.</p>
                {entries.length === 0 ? <p className="emp-muted">No daily proofs submitted yet.</p> : (
                    <div className="emp-list" style={{ marginTop: '.5rem' }}>
                        {entries.map((entry) => (
                            <div className="emp-item" key={entry.id}>
                                <div className="emp-row">
                                    <div><strong>{entry.attendance_date}</strong><div className="emp-muted">Submitted {entry.submitted_at || 'recently'}</div></div>
                                    <StatusPill tone={entry.confirmed_at ? 'success' : 'warning'}>{entry.confirmed_at ? 'Approved' : 'Awaiting Secretariat'}</StatusPill>
                                </div>
                                <a className="emp-link" href={entry.proof_url} target="_blank" rel="noreferrer">View proof photo</a>
                                {entry.confirmed_at && <div className="emp-muted">Confirmed {entry.confirmed_at}</div>}
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <form className="emp-form" onSubmit={submit} style={{ marginTop: '.8rem' }}>
                <div className="emp-field">
                    <label htmlFor={`attendance-date-${training.id}`}>Attendance date</label>
                    <input id={`attendance-date-${training.id}`} type="date" min={training.start_date || undefined} max={training.end_date && training.end_date < today ? training.end_date : today} value={form.data.attendance_date} onChange={(event) => form.setData('attendance_date', event.target.value)} required />
                    {form.errors.attendance_date && <span className="emp-error">{form.errors.attendance_date}</span>}
                </div>
                <div className="emp-field">
                    <label htmlFor={`attendance-proof-${training.id}`}>Proof photo for this day</label>
                    <input id={`attendance-proof-${training.id}`} type="file" accept="image/jpeg,image/png,image/webp" required disabled={selectedDateConfirmed || !canUploadOnDate} onChange={(event) => form.setData('proof', event.target.files?.[0] ?? null)} />
                    <span className="emp-muted">JPG, PNG, or WebP · maximum 10 MB</span>
                    {form.errors.proof && <span className="emp-error">{form.errors.proof}</span>}
                </div>
                <div className="emp-field full">
                    {selectedDateConfirmed ? <p className="emp-success">Secretariat approved this date. Select another training date to submit its proof.</p> : !canUploadOnDate ? <p className="emp-muted">Daily proof upload becomes available on the training date.</p> : <button className="emp-button" disabled={form.processing || !form.data.proof}>{form.processing ? 'Uploading...' : selectedSubmission ? 'Replace and resubmit this date’s proof' : 'Submit this day’s proof to Secretariat'}</button>}
                </div>
            </form>
        </article>
    );
}

export default function Index({ trainings = [] }) {
    const { props } = usePage();
    const dailyEntries = trainings.flatMap((training) => training.attendance_submissions ?? []);
    const waiting = dailyEntries.filter((entry) => !entry.confirmed_at).length;
    const confirmed = dailyEntries.filter((entry) => entry.confirmed_at).length;

    return (
        <AppLayout title="Training Attendance" description="Employee / Daily Attendance Proof">
            <div className="emp-page">
                <PageHero kicker="TRAINING RECORDS" title="Training attendance" description="Upload a proof photo for every day you attend, continuing each day until the training ends. The Secretariat reviews and confirms each date." href="/employee/training-applications" action="Training applications" />
                {props?.flash?.success && <div className="emp-success">{props.flash.success}</div>}
                <section className="emp-grid-3">
                    <StatCard label="Approved trainings" value={trainings.length} color="#38bdf8" />
                    <StatCard label="Days awaiting review" value={waiting} color="#facc15" />
                    <StatCard label="Days approved" value={confirmed} color="#4ade80" />
                </section>
                <Panel title="Daily attendance submissions" subtitle="Submit one proof photo for each training day">
                    <div className="emp-list">
                        {trainings.length === 0 ? <EmptyState title="No approved trainings to report" text="Approved and ongoing training activities will appear here." /> : trainings.map((training) => <AttendanceProofForm key={training.id} training={training} />)}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
