import { useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { EmptyState, PageHero, Panel, StatCard, StatusPill } from '../Shared';

function ActivityUpdateForm({ item, onSaved }) {
    const form = useForm({
        activity_status: item.status,
        start_date: item.start_date ?? '',
        end_date: item.end_date ?? '',
        progress_percent: String(item.progress_percent ?? 0),
    });

    return (
        <form className="sec-form" onSubmit={(event) => { event.preventDefault(); form.patch(`/secretariat/training-monitor/${item.id}`, { preserveScroll: true, onSuccess: onSaved }); }} style={{ marginTop: '.8rem', paddingTop: '.8rem', borderTop: '1px dashed var(--admin-border-strong)' }}>
            <div className="sec-field"><label>Start date</label><input type="date" value={form.data.start_date} onChange={(event) => form.setData('start_date', event.target.value)} />{form.errors.start_date && <span className="sec-error">{form.errors.start_date}</span>}</div>
            <div className="sec-field"><label>End date</label><input type="date" value={form.data.end_date} onChange={(event) => form.setData('end_date', event.target.value)} />{form.errors.end_date && <span className="sec-error">{form.errors.end_date}</span>}</div>
            <div className="sec-field"><label>Progress (%)</label><input type="number" min="0" max="100" value={form.data.progress_percent} onChange={(event) => form.setData('progress_percent', event.target.value)} />{form.errors.progress_percent && <span className="sec-error">{form.errors.progress_percent}</span>}</div>
            <div className="sec-field"><label>Activity status</label><select value={form.data.activity_status} onChange={(event) => form.setData('activity_status', event.target.value)} disabled={item.status === 'completed'}>{item.status === 'completed' ? <option value="completed">Completed</option> : <><option value="ongoing">Ongoing</option><option value="completed">Completed</option></>}</select>{form.errors.activity_status && <span className="sec-error">{form.errors.activity_status}</span>}</div>
            <div className="sec-field full"><button className="sec-button" disabled={form.processing}>{form.processing ? 'Saving...' : 'Save activity update'}</button></div>
        </form>
    );
}

function DailyAttendanceConfirmation({ item, submission }) {
    const form = useForm({});
    return (
        <div className="sec-item" style={{ marginTop: '.75rem' }}>
            <div className="sec-row">
                <div>
                    <div className="sec-muted">TRAINING DAY · {submission.attendance_date}</div>
                    <div className="sec-copy" style={{ marginTop: '.25rem' }}>
                        {submission.confirmed_at
                            ? `Confirmed ${submission.confirmed_at}`
                            : `Submitted ${submission.submitted_at || 'recently'} · awaiting confirmation`}
                    </div>
                </div>
                <StatusPill tone={submission.confirmed_at ? 'success' : 'warning'}>
                    {submission.confirmed_at ? 'Confirmed' : 'Needs confirmation'}
                </StatusPill>
            </div>
            <a href={submission.proof_url} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: '.65rem' }}><img src={submission.proof_url} alt={`Attendance proof for ${item.employee_name} on ${submission.attendance_date}`} style={{ display: 'block', maxWidth: 260, maxHeight: 220, objectFit: 'contain', borderRadius: 8 }} /><span className="sec-link">Open full proof photo</span></a>
            {!submission.confirmed_at && <form onSubmit={(event) => { event.preventDefault(); form.patch(`/secretariat/training-monitor/attendance/${submission.id}/confirm`, { preserveScroll: true }); }} style={{ marginTop: '.65rem' }}><button className="sec-button" disabled={form.processing}>{form.processing ? 'Confirming...' : `Confirm attendance for ${submission.attendance_date}`}</button></form>}
        </div>
    );
}

function AttendanceConfirmation({ item }) {
    const entries = item.attendance_submissions ?? [];
    const confirmedCount = entries.filter((entry) => entry.confirmed_at).length;
    return (
        <div className="sec-item" style={{ marginTop: '.75rem' }}>
            <div className="sec-row"><div><div className="sec-muted">DAILY ATTENDANCE CONFIRMATION</div><div className="sec-copy" style={{ marginTop: '.25rem' }}>{confirmedCount} of {entries.length} submitted training day(s) confirmed</div></div><StatusPill tone={item.is_attended ? 'success' : entries.length ? 'warning' : 'info'}>{item.is_attended ? 'All days confirmed' : entries.length ? 'Review daily proof' : 'Awaiting daily proof'}</StatusPill></div>
            {entries.length === 0 ? <p className="sec-muted" style={{ marginTop: '.5rem' }}>No daily attendance proof has been submitted yet.</p> : entries.map((submission) => <DailyAttendanceConfirmation key={submission.id} item={item} submission={submission} />)}
        </div>
    );
}

export default function Index({ activities, programs }) {
    const { props } = usePage();
    const [filter, setFilter] = useState('all');
    const [editing, setEditing] = useState(null);
    const visible = (activities ?? []).filter((item) => filter === 'all' || item.status === filter);
    const averageProgress = (activities ?? []).length
        ? Math.round((activities ?? []).reduce((sum, item) => sum + Number(item.progress_percent ?? 0), 0) / activities.length)
        : 0;

    return (
        <AppLayout title="Training Monitor" description="Secretariat / Approved Activities">
            <div className="sec-page">
                <PageHero kicker="ACTIVITY CONTROL BOARD" title="Training monitor" description="Maintain schedules, attendance, and progress for activities HRDC approved through the L&D Plan workflow." href="/secretariat/applications" action="Return to application inbox" />
                {props?.flash?.success && <div className="sec-success">{props.flash.success}</div>}
                <section className="sec-stats">
                    <StatCard label="Approved Activities" value={(activities ?? []).length} />
                    <StatCard label="Ongoing" value={(activities ?? []).filter((item) => item.status === 'ongoing').length} color="#38bdf8" />
                    <StatCard label="Completed" value={(activities ?? []).filter((item) => item.status === 'completed').length} color="#34d399" />
                    <StatCard label="Average Progress" value={`${averageProgress}%`} color="#facc15" />
                </section>
                <Panel title="Approved Training Activities" subtitle="Schedule, attendance, and progress from real applications" action={<select className="sec-pill" value={filter} onChange={(event) => setFilter(event.target.value)} style={{ outline: 0 }}><option value="all">All activities</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option></select>}>
                    {visible.length === 0 ? <EmptyState title="No approved activities" text="Approved applications will appear here after HRDC decisions." /> : (
                        <div className="sec-list">
                            {visible.map((item) => <article className="sec-item" key={item.id}>
                                <div className="sec-row">
                                    <div><div className="sec-title">{item.employee_name} · {item.training_title}</div><div className="sec-muted">{item.office || item.employee_id} · {item.provider || item.training_type}</div></div>
                                    <StatusPill tone={item.status === 'completed' ? 'success' : 'info'}>{item.status}</StatusPill>
                                </div>
                                <div className="sec-grid-3" style={{ marginTop: '.75rem' }}>
                                    <div><div className="sec-muted">SCHEDULE</div><div className="sec-copy">{item.start_date || 'To be scheduled'}{item.end_date ? ` to ${item.end_date}` : ''}</div><div className="sec-muted">{item.delivery_mode || 'Mode TBA'}{item.venue ? ` · ${item.venue}` : ''}</div></div>
                                    <div><div className="sec-muted">ATTENDANCE</div><div className="sec-copy">{(item.attendance_submissions ?? []).filter((entry) => entry.confirmed_at).length} / {(item.attendance_submissions ?? []).length} days confirmed</div></div>
                                    <div><div className="sec-muted">PROGRESS</div><div className="sec-row"><strong>{item.progress_percent}%</strong><button type="button" className="sec-button" onClick={() => setEditing(editing === item.id ? null : item.id)} style={{ padding: '.4rem .65rem' }}>{editing === item.id ? 'Close' : 'Update'}</button></div><div className="sec-progress" style={{ marginTop: '.35rem' }}><span style={{ width: `${item.progress_percent}%` }} /></div></div>
                                </div>
                                <AttendanceConfirmation item={item} onSaved={() => setEditing(null)} />
                                {editing === item.id && <ActivityUpdateForm item={item} onSaved={() => setEditing(null)} />}
                            </article>)}
                        </div>
                    )}
                </Panel>
                <Panel title="Published Program Schedule" subtitle="Live catalog records with open seats">
                    <div className="sec-grid-3">
                        {(programs ?? []).map((program) => <div className="sec-item" key={program.id}><div className="sec-row"><StatusPill tone="info">{program.category}</StatusPill><span className="sec-muted">{program.slots} seats</span></div><div className="sec-title" style={{ marginTop: '.6rem' }}>{program.title}</div><div className="sec-muted" style={{ marginTop: '.25rem' }}>{program.schedule}<br />{program.provider} · {program.mode}</div></div>)}
                        {(programs ?? []).length === 0 && <EmptyState title="No published programs" text="Programs published by the Secretariat will appear here." />}
                    </div>
                </Panel>
            </div>
        </AppLayout>
    );
}
