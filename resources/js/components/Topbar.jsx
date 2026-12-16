import { Link, router, usePage } from '@inertiajs/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import NotificationPanel from '@/components/NotificationPanel';

const roleLabels = {
    'system-admin': 'System Administrator',
    secretariat: 'Secretariat',
    hrdc: 'HRDC Member',
    supervisor: 'Supervisor',
    employee: 'Employee',
};

export default function Topbar({
    title,
    darkMode,
    onToggleDarkMode,
    onMobileMenuToggle,
    mobileOpen,
    notifications,
    setNotifications,
}) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const role = user?.roles?.[0] ?? 'employee';

    return (
        <header className="tb-root">
            <div className="tb-inner">
                <div className="tb-start">
                    <button
                        type="button"
                        className="text-control tb-hamburger"
                        onClick={onMobileMenuToggle}
                        aria-label="Open navigation"
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-navigation"
                    >
                        Menu
                    </button>
                    <div className="tb-location">
                        <div className="tb-office">
                            {roleLabels[role] || role}
                        </div>
                        <div className="tb-page-title">{title}</div>
                    </div>
                </div>
                <div className="tb-actions">
                    <button
                        type="button"
                        className="text-control tb-theme-button"
                        onClick={onToggleDarkMode}
                        aria-label={
                            darkMode
                                ? 'Use light appearance'
                                : 'Use dark appearance'
                        }
                    >
                        {darkMode ? 'Light mode' : 'Dark mode'}
                    </button>
                    <NotificationPanel
                        notifications={notifications}
                        onNotificationsChange={setNotifications}
                    />
                    <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                            <button
                                type="button"
                                className="tb-account-button"
                                aria-label={`Account options for ${user?.name || 'user'}`}
                            >
                                <span className="tb-info">
                                    <strong>{user?.name || 'User'}</strong>
                                    <span>{roleLabels[role] || role}</span>
                                </span>
                                <span className="tb-account-label">
                                    Account
                                </span>
                            </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                            <DropdownMenu.Content
                                className="account-popover"
                                align="end"
                                sideOffset={12}
                            >
                                <DropdownMenu.Item asChild>
                                    <Link
                                        href={`/${role === 'system-admin' ? 'admin' : role}/profile`}
                                    >
                                        My profile
                                    </Link>
                                </DropdownMenu.Item>
                                <DropdownMenu.Item asChild>
                                    <button
                                        type="button"
                                        className="logout-button"
                                        onClick={() => router.post('/logout')}
                                    >
                                        Sign out
                                    </button>
                                </DropdownMenu.Item>
                            </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                </div>
            </div>
        </header>
    );
}
