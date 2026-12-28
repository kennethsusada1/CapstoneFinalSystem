import { Link, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const roleHeaders = {
    'system-admin': { label: 'Administration' },
    secretariat: { label: 'Secretariat services' },
    hrdc: { label: 'HRDC services' },
    supervisor: { label: 'Supervisor services' },
    employee: { label: 'Employee services' },
};

const linkSets = {
    'system-admin': [
        { href: '/admin', label: 'Dashboard' },
        {
            href: '/admin/users',
            label: 'User accounts',
            group: 'Accounts and records',
        },
        {
            href: '/admin/employees',
            label: 'Employee Records',
        },
        {
            href: '/admin/audit-logs',
            label: 'Audit Trail',
            group: 'System',
        },
        { href: '/admin/hub', label: 'HRMO Hub' },
        {
            href: '/admin/settings',
            label: 'L&D Reports',
        },
    ],
    secretariat: [
        { href: '/secretariat', label: 'Dashboard' },
        {
            href: '/secretariat/applications',
            label: 'Applications',
            group: 'Training operations',
        },
        {
            href: '/secretariat/training-programs',
            label: 'Training Programs',
        },
        {
            href: '/secretariat/ld-plans',
            label: 'L&D Plans',
        },
        {
            href: '/secretariat/training-monitor',
            label: 'Training Monitor',
        },
        {
            href: '/secretariat/lap-submissions',
            label: 'LAP Submissions',
            group: 'Records and reports',
        },
        {
            href: '/secretariat/reports',
            label: 'Terminal Reports',
        },
        {
            href: '/secretariat/reports/ld-plans',
            label: 'L&D Plan Reports',
        },
    ],
    hrdc: [
        { href: '/hrdc', label: 'Dashboard' },
        {
            href: '/hrdc/ld-plans',
            label: 'L&D Plan Inbox',
            group: 'Review and approval',
        },
        {
            href: '/hrdc/program-approvals',
            label: 'Program Approvals',
        },
        {
            href: '/hrdc/reports',
            label: 'Decision Reports',
            group: 'Reports',
        },
    ],
    supervisor: [
        { href: '/supervisor', label: 'Dashboard' },
        {
            href: '/supervisor/team',
            label: 'My Team',
            group: 'Team development',
        },
        {
            href: '/supervisor/lna-reviews',
            label: 'LNA Reviews',
        },
        {
            href: '/supervisor/idp',
            label: 'Team IDP',
        },
        {
            href: '/supervisor/trainings',
            label: 'Trainings',
            group: 'Training',
        },
    ],
    employee: [
        { href: '/employee', label: 'Dashboard' },
        {
            href: '/employee/learning-needs-analysis',
            label: 'LNA Assessment',
            group: 'Learning needs',
        },
        {
            href: '/employee/recommendations',
            label: 'Recommendations',
        },
        {
            href: '/employee/training-applications',
            label: 'Training Applications',
            group: 'Training and records',
        },
        {
            href: '/employee/training-attendance',
            label: 'Training Attendance',
        },
        {
            href: '/employee/learning-action-plan',
            label: 'Learning Action Plan',
        },
        {
            href: '/employee/history',
            label: 'History',
        },
    ],
};

export default function Sidebar({
    collapsed,
    onToggle,
    mobileOpen,
    onMobileClose,
}) {
    const { url, props } = usePage();
    const role = props.auth?.user?.roles?.[0] ?? 'employee';
    const header = roleHeaders[role] ?? roleHeaders.employee;
    const links = linkSets[role] ?? linkSets.employee;
    const [isMobile, setIsMobile] = useState(
        () => window.matchMedia('(max-width: 767px)').matches,
    );
    const dialogRef = useRef(null);
    const currentPath = url.split('?')[0].replace(/\/+$/, '') || '/';
    const activeHref = links
        .filter(
            ({ href }) =>
                currentPath === href || currentPath.startsWith(`${href}/`),
        )
        .sort((a, b) => b.href.length - a.href.length)[0]?.href;

    useEffect(() => {
        const media = window.matchMedia('(max-width: 767px)');
        const onChange = (event) => {
            setIsMobile(event.matches);
            onMobileClose();
        };
        media.addEventListener('change', onChange);

        return () => media.removeEventListener('change', onChange);
    }, [onMobileClose]);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!isMobile || !dialog) {
            return;
        }

        if (mobileOpen && !dialog.open) {
            dialog.showModal();
        } else if (!mobileOpen && dialog.open) {
            dialog.close();
        }
    }, [isMobile, mobileOpen]);

    const navigation = (
        <aside
            className={`admin-sidebar${collapsed && !isMobile ? 'sb-collapsed' : ''}`}
        >
            <div className="sb-brand">
                <div className="sb-brand-text">
                    <div className="sb-app-name">Smart L&amp;D</div>
                    <div className="sb-sub">Personnel services</div>
                </div>
                <button
                    type="button"
                    className="sb-toggle sb-desktop-toggle sb-desktop-only"
                    onClick={onToggle}
                    aria-label={
                        collapsed ? 'Expand navigation' : 'Collapse navigation'
                    }
                    aria-expanded={!collapsed}
                >
                    {collapsed ? 'Expand' : 'Compact'}
                </button>
                <button
                    type="button"
                    className="sb-toggle sb-mobile-only"
                    onClick={onMobileClose}
                    aria-label="Close navigation"
                >
                    Close
                </button>
            </div>
            <div className="sb-section-label">{header.label}</div>
            <nav className="sb-nav" aria-label="Primary">
                <ul>
                    {links.map(({ href, label, group }) => (
                        <li key={href}>
                            {group && (
                                <h2 className="sb-group-label">{group}</h2>
                            )}
                            <Link
                                href={href}
                                className="sb-link"
                                aria-current={
                                    href === activeHref ? 'page' : undefined
                                }
                                aria-label={label}
                                title={collapsed ? label : undefined}
                                onClick={isMobile ? onMobileClose : undefined}
                            >
                                <span className="sb-link-label">{label}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className="sb-footer">
                <strong>Human Resource Management Office</strong>Personnel
                development portal
            </div>
        </aside>
    );

    if (isMobile) {
        return (
            <dialog
                ref={dialogRef}
                id="mobile-navigation"
                className="mobile-nav-dialog"
                aria-label={header.label}
                onClose={onMobileClose}
                onClick={(event) => {
                    if (
                        event.target === event.currentTarget &&
                        event.clientX >
                            event.currentTarget.getBoundingClientRect().right
                    ) {
                        onMobileClose();
                    }
                }}
            >
                {navigation}
            </dialog>
        );
    }

    return navigation;
}
